from math import ceil

from flask import Blueprint, jsonify, request
from flask_jwt_extended import verify_jwt_in_request
from sqlalchemy import and_, or_

from config import db
from middleware.auth import (
    VALID_EMPLOYMENT_TYPES,
    VALID_JOB_STATUSES,
    ValidationError,
    get_current_user_id,
    get_current_user_role,
    parse_optional_int,
    require_fields,
    role_required,
    validate_enum,
    validate_salary_range,
)
from models import Application, CompanyProfile, Job

jobs_bp = Blueprint("jobs", __name__, url_prefix="/api")


def get_owned_job(job_id: int, recruiter_id: int) -> Job:
    """Fetch a job posting and verify recruiter ownership."""
    job = db.session.get(Job, job_id)
    if not job:
        raise ValidationError("Job posting not found.", status_code=404)
    if job.recruiter_id != recruiter_id:
        raise ValidationError(
            "You do not have permission to modify this job posting.",
            status_code=403,
        )
    return job


def create_job_record(recruiter_id: int, data: dict) -> Job:
    """Validate and persist a new job posting for the recruiter's company."""
    company = CompanyProfile.query.filter_by(recruiter_id=recruiter_id).first()
    if not company:
        raise ValidationError(
            "Please create your company profile before posting a job.",
            status_code=400,
        )

    require_fields(
        data,
        ["title", "description", "skills_required", "location", "employment_type"],
    )

    employment_type = validate_enum(
        data["employment_type"].strip(), VALID_EMPLOYMENT_TYPES, "employment_type"
    )
    status = validate_enum(
        (data.get("status") or "Open").strip(), VALID_JOB_STATUSES, "status"
    )
    salary_min = parse_optional_int(data.get("salary_min"), "salary_min", minimum=0)
    salary_max = parse_optional_int(data.get("salary_max"), "salary_max", minimum=0)
    validate_salary_range(salary_min, salary_max)

    job = Job(
        company_id=company.id,
        recruiter_id=recruiter_id,
        title=data["title"].strip(),
        description=data["description"].strip(),
        requirements=(data.get("requirements") or "").strip(),
        skills_required=data["skills_required"].strip(),
        location=data["location"].strip(),
        salary_min=salary_min,
        salary_max=salary_max,
        employment_type=employment_type,
        status=status,
    )
    db.session.add(job)
    db.session.commit()
    return job


def update_job_record(job_id: int, recruiter_id: int, data: dict) -> Job:
    """Validate and update an existing job owned by the recruiter."""
    job = get_owned_job(job_id, recruiter_id)

    for text_field in ("title", "description", "skills_required", "location"):
        if text_field in data:
            val = str(data[text_field] or "").strip()
            if not val:
                raise ValidationError(f"{text_field} cannot be empty.")
            setattr(job, text_field, val)

    if "requirements" in data:
        job.requirements = str(data.get("requirements") or "").strip()
    if "employment_type" in data:
        job.employment_type = validate_enum(
            str(data["employment_type"]).strip(),
            VALID_EMPLOYMENT_TYPES,
            "employment_type",
        )
    if "status" in data:
        job.status = validate_enum(
            str(data["status"]).strip(), VALID_JOB_STATUSES, "status"
        )

    salary_min = (
        parse_optional_int(data.get("salary_min"), "salary_min", minimum=0)
        if "salary_min" in data
        else job.salary_min
    )
    salary_max = (
        parse_optional_int(data.get("salary_max"), "salary_max", minimum=0)
        if "salary_max" in data
        else job.salary_max
    )
    validate_salary_range(salary_min, salary_max)
    job.salary_min = salary_min
    job.salary_max = salary_max

    db.session.commit()
    return job


def _escape_like(term: str) -> str:
    """Escape SQL LIKE wildcards in user-supplied search strings."""
    return term.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_")


def delete_job_record(job_id: int, recruiter_id: int) -> None:
    """Delete a job posting owned by the recruiter."""
    job = get_owned_job(job_id, recruiter_id)
    db.session.delete(job)
    db.session.commit()


@jobs_bp.get("/jobs")
def list_jobs():
    """Search, filter, and paginate open job postings."""
    params = request.args.to_dict()
    query = Job.query.join(CompanyProfile, Job.company_id == CompanyProfile.id).filter(
        Job.status == "Open"
    )

    keyword = (params.get("q") or "").strip()
    if keyword:
        pattern = f"%{_escape_like(keyword)}%"
        query = query.filter(
            or_(
                Job.title.ilike(pattern, escape="\\"),
                Job.description.ilike(pattern, escape="\\"),
                Job.skills_required.ilike(pattern, escape="\\"),
                CompanyProfile.company_name.ilike(pattern, escape="\\"),
            )
        )

    skills_param = (params.get("skills") or "").strip()
    if skills_param:
        tokens = [s.strip() for s in skills_param.split(",") if s.strip()]
        if tokens:
            query = query.filter(
                and_(
                    *[
                        Job.skills_required.ilike(
                            f"%{_escape_like(t)}%", escape="\\"
                        )
                        for t in tokens
                    ]
                )
            )

    location = (params.get("location") or "").strip()
    if location:
        query = query.filter(
            Job.location.ilike(f"%{_escape_like(location)}%", escape="\\")
        )

    employment_type = (params.get("employment_type") or "").strip()
    if employment_type:
        types = [t.strip() for t in employment_type.split(",") if t.strip()]
        valid_types = [
            validate_enum(t, VALID_EMPLOYMENT_TYPES, "employment_type") for t in types
        ]
        query = query.filter(Job.employment_type.in_(valid_types))

    salary_min = parse_optional_int(params.get("salary_min"), "salary_min", minimum=0)
    salary_max = parse_optional_int(params.get("salary_max"), "salary_max", minimum=0)
    validate_salary_range(salary_min, salary_max)

    if salary_min is not None:
        query = query.filter(
            or_(
                Job.salary_max >= salary_min,
                and_(Job.salary_max.is_(None), Job.salary_min >= salary_min),
            )
        )

    if salary_max is not None:
        query = query.filter(
            or_(
                Job.salary_min <= salary_max,
                and_(Job.salary_min.is_(None), Job.salary_max <= salary_max),
            )
        )

    sort_by = (params.get("sort") or "newest").strip().lower()
    if sort_by == "salary_desc":
        query = query.order_by(Job.salary_max.desc(), Job.created_at.desc())
    elif sort_by == "salary_asc":
        query = query.order_by(Job.salary_min.asc(), Job.created_at.desc())
    else:
        query = query.order_by(Job.created_at.desc())

    page = parse_optional_int(params.get("page"), "page", minimum=1) or 1
    per_page = min(
        parse_optional_int(params.get("per_page"), "per_page", minimum=1) or 10, 50
    )

    total = query.count()
    items = query.offset((page - 1) * per_page).limit(per_page).all()

    return (
        jsonify(
            {
                "items": [job.to_dict(include_company=True) for job in items],
                "total": total,
                "page": page,
                "per_page": per_page,
                "total_pages": max(1, ceil(total / per_page)),
            }
        ),
        200,
    )


@jobs_bp.get("/jobs/<int:job_id>")
def job_detail(job_id: int):
    """Return full job detail and application state for an authenticated candidate."""
    verify_jwt_in_request(optional=True)
    try:
        user_id = get_current_user_id()
        role = get_current_user_role()
    except (TypeError, ValueError):
        user_id = None
        role = ""

    job = db.session.get(Job, job_id)
    if not job:
        raise ValidationError("Job posting not found.", status_code=404)

    data = job.to_dict(include_company=True)
    if job.company:
        data["company"]["description"] = job.company.description or ""

    data["has_applied"] = False
    if user_id and role == "candidate":
        existing = Application.query.filter_by(
            job_id=job.id, candidate_id=user_id
        ).first()
        if existing:
            data["has_applied"] = True
            data["application_status"] = existing.status

    return jsonify({"job": data}), 200


@jobs_bp.post("/jobs")
@role_required("recruiter")
def post_job():
    """Post a new job as an authenticated recruiter."""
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


@jobs_bp.put("/jobs/<int:job_id>")
@role_required("recruiter")
def edit_job(job_id: int):
    """Edit an existing job posting owned by the recruiter."""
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


@jobs_bp.delete("/jobs/<int:job_id>")
@role_required("recruiter")
def remove_job(job_id: int):
    """Delete a job posting owned by the recruiter."""
    delete_job_record(job_id, get_current_user_id())
    return jsonify({"message": "Job deleted successfully."}), 200


@jobs_bp.get("/companies/<int:company_id>")
def public_company_profile(company_id: int):
    """Return a public company profile along with its open job postings."""
    company = db.session.get(CompanyProfile, company_id)
    if not company:
        raise ValidationError("Company profile not found.", status_code=404)

    open_jobs = (
        Job.query.filter_by(company_id=company.id, status="Open")
        .order_by(Job.created_at.desc())
        .all()
    )
    return (
        jsonify(
            {
                "company": company.to_dict(),
                "jobs": [job.to_dict(include_company=False) for job in open_jobs],
            }
        ),
        200,
    )
