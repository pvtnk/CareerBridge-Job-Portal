import os
from pathlib import Path
import uuid

from flask import Blueprint, current_app, jsonify, request, send_from_directory
from flask_jwt_extended import jwt_required
from werkzeug.utils import secure_filename

from config import db
from middleware.auth import (
    ValidationError,
    get_current_user_id,
    get_current_user_role,
    parse_optional_int,
    role_required,
)
from models import Application, CandidateProfile, Job, User

candidates_bp = Blueprint("candidates", __name__, url_prefix="/api")


RESUME_MAGIC_PREFIXES = {
    "pdf": (b"%PDF-",),
    "doc": (b"\xd0\xcf\x11\xe0\xa1\xb1\x1a\xe1",),
    "docx": (b"PK\x03\x04", b"PK\x05\x06"),
}


def _validate_resume_signature(file_storage, ext: str) -> None:
    """Verify uploaded file header bytes match its declared resume extension."""
    prefixes = RESUME_MAGIC_PREFIXES.get(ext, ())
    if not prefixes:
        return
    header = file_storage.stream.read(16)
    file_storage.stream.seek(0)
    if not any(header.startswith(prefix) for prefix in prefixes):
        raise ValidationError(
            "Uploaded file content does not match the declared resume format."
        )


def _save_resume(
    file_storage, upload_folder: str, allowed_extensions: set[str]
) -> tuple[str, str]:
    """Validate extension and header bytes, then save resume with a UUID filename."""
    if not file_storage or not file_storage.filename:
        raise ValidationError("Please select a resume file to upload.")

    original_name = secure_filename(file_storage.filename)
    if not original_name or "." not in original_name:
        raise ValidationError("Invalid file name. Allowed formats: PDF, DOC, DOCX.")

    ext = original_name.rsplit(".", 1)[1].lower()
    if ext not in allowed_extensions:
        raise ValidationError(
            "Unsupported file format. Please upload a PDF, DOC, or DOCX file.",
            details={"allowed_extensions": sorted(allowed_extensions)},
        )

    _validate_resume_signature(file_storage, ext)

    os.makedirs(upload_folder, exist_ok=True)
    stored_name = f"{uuid.uuid4().hex}.{ext}"
    file_storage.save(str(Path(upload_folder) / stored_name))
    return stored_name, original_name


def _cleanup_unused_resume(stored_filename: str | None, upload_folder: str) -> None:
    """Remove an old resume from disk only when no application references it."""
    if not stored_filename:
        return
    if Application.query.filter_by(resume_path=stored_filename).first():
        return
    target = Path(upload_folder) / stored_filename
    if target.is_file():
        target.unlink()


@candidates_bp.get("/candidate/profile")
@role_required("candidate")
def get_profile():
    """Return the authenticated job seeker's profile."""
    profile = CandidateProfile.query.filter_by(user_id=get_current_user_id()).first()
    if not profile:
        raise ValidationError("Candidate profile not found.", status_code=404)
    return jsonify({"profile": profile.to_dict()}), 200


@candidates_bp.put("/candidate/profile")
@role_required("candidate")
def update_profile():
    """Update the authenticated job seeker's profile details."""
    user_id = get_current_user_id()
    user = db.session.get(User, user_id)
    profile = CandidateProfile.query.filter_by(user_id=user_id).first()
    if not user or not profile:
        raise ValidationError("Candidate profile not found.", status_code=404)

    data = request.get_json(silent=True) or {}
    if "full_name" in data and str(data["full_name"]).strip():
        user.full_name = str(data["full_name"]).strip()
    for field in ("phone", "location", "headline", "skills", "bio"):
        if field in data:
            setattr(profile, field, str(data.get(field) or "").strip())
    if "experience_years" in data:
        exp = parse_optional_int(
            data.get("experience_years"), "experience_years", minimum=0
        )
        profile.experience_years = exp if exp is not None else 0

    db.session.commit()
    return (
        jsonify(
            {"message": "Profile updated successfully.", "profile": profile.to_dict()}
        ),
        200,
    )


@candidates_bp.post("/candidate/resume")
@role_required("candidate")
def upload_resume():
    """Upload or replace the authenticated candidate's resume file."""
    profile = CandidateProfile.query.filter_by(user_id=get_current_user_id()).first()
    if not profile:
        raise ValidationError("Candidate profile not found.", status_code=404)

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    stored_name, original_name = _save_resume(
        request.files.get("resume"),
        upload_folder,
        current_app.config["ALLOWED_RESUME_EXTENSIONS"],
    )

    previous_resume = profile.resume_path
    profile.resume_path = stored_name
    profile.resume_filename = original_name
    db.session.commit()

    if previous_resume and previous_resume != stored_name:
        _cleanup_unused_resume(previous_resume, upload_folder)

    return (
        jsonify(
            {"message": "Resume uploaded successfully.", "profile": profile.to_dict()}
        ),
        200,
    )


@candidates_bp.post("/jobs/<int:job_id>/apply")
@role_required("candidate")
def apply_to_job(job_id: int):
    """Apply to an open job posting using the candidate's uploaded resume."""
    candidate_id = get_current_user_id()
    job = db.session.get(Job, job_id)
    if not job:
        raise ValidationError("Job posting not found.", status_code=404)
    if job.status != "Open":
        raise ValidationError(
            "This job posting is closed and no longer accepting applications."
        )

    profile = CandidateProfile.query.filter_by(user_id=candidate_id).first()
    if not profile or not profile.resume_path or not profile.resume_filename:
        raise ValidationError(
            "Please upload your resume in your profile before applying."
        )

    if Application.query.filter_by(job_id=job_id, candidate_id=candidate_id).first():
        raise ValidationError("You have already applied to this job.", status_code=409)

    data = request.get_json(silent=True) or {}
    application = Application(
        job_id=job_id,
        candidate_id=candidate_id,
        resume_path=profile.resume_path,
        resume_filename=profile.resume_filename,
        cover_letter=str(data.get("cover_letter") or "").strip(),
        status="Applied",
    )
    db.session.add(application)
    db.session.commit()
    return (
        jsonify(
            {
                "message": "Application submitted successfully.",
                "application": application.to_dict(include_job=True),
            }
        ),
        201,
    )


@candidates_bp.get("/candidate/applications")
@role_required("candidate")
def list_applied_jobs():
    """View all jobs applied to by the authenticated candidate."""
    applications = (
        Application.query.filter_by(candidate_id=get_current_user_id())
        .order_by(Application.applied_at.desc())
        .all()
    )
    return (
        jsonify(
            {"applications": [app.to_dict(include_job=True) for app in applications]}
        ),
        200,
    )


@candidates_bp.get("/candidate/applications/<int:application_id>/status")
@role_required("candidate")
def track_application_status(application_id: int):
    """Track current status for a single application owned by the candidate."""
    application = db.session.get(Application, application_id)
    if not application:
        raise ValidationError("Application not found.", status_code=404)
    if application.candidate_id != get_current_user_id():
        raise ValidationError(
            "You do not have permission to view this application.", status_code=403
        )
    return jsonify({"application": application.to_dict(include_job=True)}), 200


@candidates_bp.get("/resumes/<path:filename>")
@jwt_required()
def download_resume(filename: str):
    """Serve an uploaded resume to the owning candidate or an authorized recruiter."""
    safe_name = os.path.basename(filename)
    if safe_name != filename:
        raise ValidationError("Invalid resume path.", status_code=400)

    user_id = get_current_user_id()
    role = get_current_user_role()
    authorized = False

    if role == "candidate":
        profile = CandidateProfile.query.filter_by(user_id=user_id).first()
        authorized = bool(
            (profile and profile.resume_path == safe_name)
            or Application.query.filter_by(
                candidate_id=user_id, resume_path=safe_name
            ).first()
        )
    elif role == "recruiter":
        authorized = (
            Application.query.join(Job, Application.job_id == Job.id)
            .filter(
                Application.resume_path == safe_name,
                Job.recruiter_id == user_id,
            )
            .first()
            is not None
        )

    if not authorized:
        raise ValidationError(
            "You do not have permission to access this resume.", status_code=403
        )

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    if not (Path(upload_folder) / safe_name).is_file():
        raise ValidationError("Resume file not found on server.", status_code=404)

    return send_from_directory(upload_folder, safe_name, as_attachment=True)
