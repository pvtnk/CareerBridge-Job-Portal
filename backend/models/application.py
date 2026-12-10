from config import db, utcnow


class Application(db.Model):
    """Job application linking a Candidate to a Job posting."""

    __tablename__ = "applications"
    __table_args__ = (
        db.UniqueConstraint("job_id", "candidate_id", name="uq_job_candidate"),
    )

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    job_id = db.Column(
        db.Integer,
        db.ForeignKey("jobs.id", ondelete="CASCADE"),
        nullable=False,
    )
    candidate_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    resume_path = db.Column(db.String(255), nullable=False)
    resume_filename = db.Column(db.String(255), nullable=False)
    cover_letter = db.Column(db.Text, default="")
    status = db.Column(
        db.Enum(
            "Applied",
            "Under Review",
            "Shortlisted",
            "Interview",
            "Rejected",
            "Hired",
            name="application_status_enum",
        ),
        default="Applied",
        nullable=False,
    )
    recruiter_notes = db.Column(db.Text, default="")
    applied_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    job = db.relationship("Job", back_populates="applications")
    candidate = db.relationship("User", back_populates="applications")

    def to_dict(
        self, include_job: bool = False, include_candidate: bool = False
    ) -> dict:
        """Serialize application record with optional job or candidate context."""
        data = {
            "id": self.id,
            "job_id": self.job_id,
            "candidate_id": self.candidate_id,
            "resume_filename": self.resume_filename,
            "resume_url": f"/api/resumes/{self.resume_path}",
            "cover_letter": self.cover_letter or "",
            "status": self.status,
            "recruiter_notes": self.recruiter_notes or "",
            "applied_at": self.applied_at.isoformat() if self.applied_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_job and self.job:
            data["job"] = {
                "id": self.job.id,
                "title": self.job.title,
                "location": self.job.location,
                "employment_type": self.job.employment_type,
                "salary_min": self.job.salary_min,
                "salary_max": self.job.salary_max,
                "status": self.job.status,
                "company_name": (
                    self.job.company.company_name if self.job.company else None
                ),
                "company_id": self.job.company_id,
            }
        if include_candidate and self.candidate:
            profile = self.candidate.candidate_profile
            data["candidate"] = {
                "id": self.candidate.id,
                "full_name": self.candidate.full_name,
                "email": self.candidate.email,
                "phone": profile.phone if profile else "",
                "location": profile.location if profile else "",
                "headline": profile.headline if profile else "",
                "skills": profile.skills if profile else "",
                "experience_years": profile.experience_years if profile else 0,
            }
        return data
