from flask import Blueprint, jsonify, request
from sqlalchemy import func

from config import db
from middleware.auth import (
    VALID_APPLICATION_STATUSES,
    ValidationError,
    get_current_user_id,
    require_fields,
    role_required,
    validate_enum,
    validate_http_url,
)
from models import Application, CompanyProfile, Job
from routes.jobs import (
    create_job_record,
    delete_job_record,
    get_owned_job,
    update_job_record,
)

recruiters_bp = Blueprint("recruiters", __name__, url_prefix="/api")


def _create_company(recruiter_id: int, data: dict) -> CompanyProfile:
    """Create a new company profile for a recruiter who does not yet have one."""
    if CompanyProfile.query.filter_by(recruiter_id=recruiter_id).first():
        raise ValidationError(
            "Company profile already exists. Use PUT to update it.",
            status_code=409,
        )

    require_fields(data, ["company_name"])
    company = CompanyProfile(
        recruiter_id=recruiter_id,
        company_name=data["company_name"].strip(),
        industry=(data.get("industry") or "").strip(),
        location=(data.get("location") or "").strip(),
        website=validate_http_url(data.get("website") or ""),
        company_size=(data.get("company_size") or "").strip(),
        description=(data.get("description") or "").strip(),
    )
    db.session.add(company)
    db.session.commit()
    return company


@recruiters_bp.get("/recruiter/dashboard")
@role_required("recruiter")
def dashboard():
    """Return recruiter KPI metrics and recent applications."""
    recruiter_id = get_current_user_id()
    total_jobs = Job.query.filter_by(recruiter_id=recruiter_id).count()
    open_jobs = Job.query.filter_by(recruiter_id=recruiter_id, status="Open").count()

    status_rows = (
        db.session.query(Application.status, func.count(Application.id))
        .join(Job, Application.job_id == Job.id)
        .filter(Job.recruiter_id == recruiter_id)
        .group_by(Application.status)
        .all()
    )
    status_breakdown = {status: 0 for status in VALID_APPLICATION_STATUSES}
    total_applications = 0
    for status_name, count in status_rows:
        status_breakdown[status_name] = count
        total_applications += count

    recent_apps = (
        Application.query.join(Job, Application.job_id == Job.id)
        .filter(Job.recruiter_id == recruiter_id)
        .order_by(Application.applied_at.desc())
        .limit(5)
        .all()
    )

    return (
        jsonify(
            {
                "stats": {
                    "total_jobs": total_jobs,
                    "open_jobs": open_jobs,
                    "closed_jobs": total_jobs - open_jobs,
                    "total_applications": total_applications,
                    "status_breakdown": status_breakdown,
                },
                "recent_applications": [
                    app.to_dict(include_job=True, include_candidate=True)
                    for app in recent_apps
                ],
            }
        ),
        200,
    )


@recruiters_bp.get("/recruiter/company")
@role_required("recruiter")
def get_company():
    """Return the authenticated recruiter's company profile."""
    company = CompanyProfile.query.filter_by(
        recruiter_id=get_current_user_id()
    ).first()
    if not company:
        raise ValidationError("Company profile not found.", status_code=404)
    return jsonify({"company": company.to_dict()}), 200


@recruiters_bp.post("/recruiter/company")
@role_required("recruiter")
def create_company():
    """Create a company profile for the authenticated recruiter."""
    company = _create_company(
        get_current_user_id(), request.get_json(silent=True) or {}
    )
    return (
        jsonify(
            {
                "message": "Company profile created successfully.",
                "company": company.to_dict(),
            }
        ),
        201,
    )


@recruiters_bp.put("/recruiter/company")
@role_required("recruiter")
def update_company():
    """Update (or create if absent) the recruiter's company profile."""
    recruiter_id = get_current_user_id()
    data = request.get_json(silent=True) or {}
    company = CompanyProfile.query.filter_by(recruiter_id=recruiter_id).first()

    if not company:
        company = _create_company(recruiter_id, data)
    else:
        if "company_name" in data:
            name = str(data.get("company_name") or "").strip()
            if not name:
                raise ValidationError("Company name cannot be empty.")
            company.company_name = name
        for field in ("industry", "location", "company_size", "description"):
            if field in data:
                setattr(company, field, str(data.get(field) or "").strip())
        if "website" in data:
            company.website = validate_http_url(data.get("website") or "")
        db.session.commit()

    return (
        jsonify(
            {
                "message": "Company profile saved successfully.",
                "company": company.to_dict(),
            }
        ),
        200,
    )


@recruiters_bp.get("/recruiter/jobs")
@role_required("recruiter")
def list_recruiter_jobs():
    """View all jobs posted by the authenticated recruiter with applicant counts."""
    rows = (
        db.session.query(Job, func.count(Application.id))
        .outerjoin(Application, Application.job_id == Job.id)
        .filter(Job.recruiter_id == get_current_user_id())
        .group_by(Job.id)
        .order_by(Job.created_at.desc())
        .all()
    )

    jobs_payload = []
    for job, app_count in rows:
        item = job.to_dict(include_company=True)
        item["applicant_count"] = app_count
        jobs_payload.append(item)

    return jsonify({"jobs": jobs_payload}), 200


@recruiters_bp.post("/recruiter/jobs")
@role_required("recruiter")
def create_recruiter_job():
    """Post a new job under /api/recruiter/jobs."""
    job = create_job_record(get_current_user_id(), request.get_json(silent=True))
    return (
        jsonify(
            {
                "message": "Job posted successfully.",
                "job": job.to_dict(include_company=True),
            }
        ),
        201,
    )


@recruiters_bp.put("/recruiter/jobs/<int:job_id>")
@role_required("recruiter")
def edit_recruiter_job(job_id: int):
    """Edit a recruiter-owned job under /api/recruiter/jobs/<job_id>."""
    job = update_job_record(
        job_id, get_current_user_id(), request.get_json(silent=True) or {}
    )
    return (
        jsonify(
            {
                "message": "Job updated successfully.",
                "job": job.to_dict(include_company=True),
            }
        ),
        200,
    )


def _filter_applications_by_status(query):
    """Apply optional status query filter to an Application query."""
    status_filter = (request.args.get("status") or "").strip()
    if status_filter:
        validate_enum(status_filter, VALID_APPLICATION_STATUSES, "status")
        query = query.filter(Application.status == status_filter)
    return query.order_by(Application.applied_at.desc()).all()


@recruiters_bp.delete("/recruiter/jobs/<int:job_id>")
@role_required("recruiter")
def remove_recruiter_job(job_id: int):
    """Delete a recruiter-owned job under /api/recruiter/jobs/<job_id>."""
    delete_job_record(job_id, get_current_user_id())
    return jsonify({"message": "Job deleted successfully."}), 200


@recruiters_bp.get("/recruiter/applications")
@role_required("recruiter")
def list_all_applications():
    """View all applications received across all jobs posted by the recruiter."""
    query = Application.query.join(Job, Application.job_id == Job.id).filter(
        Job.recruiter_id == get_current_user_id()
    )
    applications = _filter_applications_by_status(query)
    return (
        jsonify(
            {
                "applications": [
                    app.to_dict(include_job=True, include_candidate=True)
                    for app in applications
                ]
            }
        ),
        200,
    )


@recruiters_bp.get("/recruiter/jobs/<int:job_id>/applications")
@role_required("recruiter")
def list_job_applications(job_id: int):
    """View applications received for a specific recruiter-owned job."""
    job = get_owned_job(job_id, get_current_user_id())
    applications = _filter_applications_by_status(
        Application.query.filter_by(job_id=job.id)
    )
    return (
        jsonify(
            {
                "job": job.to_dict(include_company=True),
                "applications": [
                    app.to_dict(include_candidate=True) for app in applications
                ],
            }
        ),
        200,
    )


@recruiters_bp.patch("/applications/<int:application_id>/status")
@role_required("recruiter")
def change_application_status(application_id: int):
    """Update an application's status and optional recruiter notes."""
    application = db.session.get(Application, application_id)
    if not application:
        raise ValidationError("Application not found.", status_code=404)
    if not application.job or application.job.recruiter_id != get_current_user_id():
        raise ValidationError(
            "You do not have permission to manage this application.",
            status_code=403,
        )

    data = request.get_json(silent=True) or {}
    if "status" in data:
        application.status = validate_enum(
            str(data["status"]).strip(), VALID_APPLICATION_STATUSES, "status"
        )
    if "recruiter_notes" in data:
        application.recruiter_notes = str(data.get("recruiter_notes") or "").strip()

    db.session.commit()
    return (
        jsonify(
            {
                "message": "Application updated successfully.",
                "application": application.to_dict(
                    include_job=True, include_candidate=True
                ),
            }
        ),
        200,
    )
