from config import db, utcnow


class CompanyProfile(db.Model):
    """Employer company profile owned by a Recruiter user."""

    __tablename__ = "company_profiles"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    recruiter_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    company_name = db.Column(db.String(150), nullable=False)
    industry = db.Column(db.String(100), default="")
    location = db.Column(db.String(120), default="")
    website = db.Column(db.String(255), default="")
    company_size = db.Column(db.String(50), default="")
    description = db.Column(db.Text, default="")
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    recruiter = db.relationship("User", back_populates="company_profile")
    jobs = db.relationship(
        "Job",
        back_populates="company",
        cascade="all, delete-orphan",
    )

    def to_dict(self) -> dict:
        """Serialize company profile fields."""
        return {
            "id": self.id,
            "recruiter_id": self.recruiter_id,
            "company_name": self.company_name,
            "industry": self.industry or "",
            "location": self.location or "",
            "website": self.website or "",
            "company_size": self.company_size or "",
            "description": self.description or "",
            "created_at": self.created_at.isoformat() if self.created_at else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }
