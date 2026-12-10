from config import db, utcnow


class Job(db.Model):
    """Job posting created by a Recruiter for their company."""

    __tablename__ = "jobs"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    company_id = db.Column(
        db.Integer,
        db.ForeignKey("company_profiles.id", ondelete="CASCADE"),
        nullable=False,
    )
    recruiter_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        nullable=False,
    )
    title = db.Column(db.String(150), nullable=False, index=True)
    description = db.Column(db.Text, nullable=False)
    requirements = db.Column(db.Text, default="")
    skills_required = db.Column(db.String(500), nullable=False)
    location = db.Column(db.String(120), nullable=False, index=True)
    salary_min = db.Column(db.Integer, nullable=True)
    salary_max = db.Column(db.Integer, nullable=True)
    employment_type = db.Column(
        db.Enum(
            "Full-time",
            "Part-time",
            "Contract",
            "Internship",
            "Remote",
            name="employment_type_enum",
        ),
        nullable=False,
        index=True,
    )
    status = db.Column(
        db.Enum("Open", "Closed", name="job_status_enum"),
        default="Open",
        nullable=False,
    )
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    company = db.relationship("CompanyProfile", back_populates="jobs")
    recruiter = db.relationship("User", back_populates="jobs")
    applications = db.relationship(
        "Application",
        back_populates="job",
        cascade="all, delete-orphan",
    )

    def to_dict(self, include_company: bool = True) -> dict:
        """Serialize job attributes with optional nested company summary."""
        data = {
            "id": self.id,
            "company_id": self.company_id,
            "recruiter_id": self.recruiter_id,
            "title": self.title,
            "description": self.description,
            "requirements": self.requirements or "",
            "skills_required": self.skills_required,
            "skills_list": [
                s.strip() for s in self.skills_required.split(",") if s.strip()
            ],
            "location": self.location,
            "salary_min": self.salary_min,
            "salary_max": self.salary_max,
            "employment_type": self.employment_type,
            "status": self.status,
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
        if include_company and self.company:
            data["company"] = {
                "id": self.company.id,
                "company_name": self.company.company_name,
                "industry": self.company.industry,
                "location": self.company.location,
                "website": self.company.website,
                "company_size": self.company.company_size,
            }
        return data
