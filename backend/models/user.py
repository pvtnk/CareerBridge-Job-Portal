import bcrypt

from config import db, utcnow


class User(db.Model):
    """Core user account supporting candidate and recruiter roles."""

    __tablename__ = "users"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    full_name = db.Column(db.String(120), nullable=False)
    email = db.Column(db.String(150), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    role = db.Column(
        db.Enum("candidate", "recruiter", name="user_role_enum"),
        nullable=False,
    )
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
    updated_at = db.Column(
        db.DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    candidate_profile = db.relationship(
        "CandidateProfile",
        back_populates="user",
        uselist=False,
        cascade="all, delete-orphan",
    )
    company_profile = db.relationship(
        "CompanyProfile",
        back_populates="recruiter",
        uselist=False,
        cascade="all, delete-orphan",
    )
    jobs = db.relationship(
        "Job",
        back_populates="recruiter",
        cascade="all, delete-orphan",
    )
    applications = db.relationship(
        "Application",
        back_populates="candidate",
        cascade="all, delete-orphan",
    )

    def set_password(self, password: str) -> None:
        """Hash and store a plaintext password using bcrypt."""
        salt = bcrypt.gensalt()
        hashed = bcrypt.hashpw(password.encode("utf-8"), salt)
        self.password_hash = hashed.decode("utf-8")

    def check_password(self, password: str) -> bool:
        """Verify a plaintext password against the stored bcrypt hash."""
        if not self.password_hash:
            return False
        return bcrypt.checkpw(
            password.encode("utf-8"),
            self.password_hash.encode("utf-8"),
        )

    def to_dict(self) -> dict:
        """Serialize public user attributes."""
        return {
            "id": self.id,
            "full_name": self.full_name,
            "email": self.email,
            "role": self.role,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }


class CandidateProfile(db.Model):
    """Profile and resume metadata for a Job Seeker."""

    __tablename__ = "candidate_profiles"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    user_id = db.Column(
        db.Integer,
        db.ForeignKey("users.id", ondelete="CASCADE"),
        unique=True,
        nullable=False,
    )
    phone = db.Column(db.String(30), default="")
    location = db.Column(db.String(120), default="")
    headline = db.Column(db.String(200), default="")
    skills = db.Column(db.Text, default="")
    experience_years = db.Column(db.Integer, default=0, nullable=False)
    bio = db.Column(db.Text, default="")
    resume_filename = db.Column(db.String(255), nullable=True)
    resume_path = db.Column(db.String(255), nullable=True)
    updated_at = db.Column(
        db.DateTime, default=utcnow, onupdate=utcnow, nullable=False
    )

    user = db.relationship("User", back_populates="candidate_profile")

    def to_dict(self) -> dict:
        """Serialize candidate profile fields."""
        return {
            "id": self.id,
            "user_id": self.user_id,
            "full_name": self.user.full_name if self.user else None,
            "email": self.user.email if self.user else None,
            "phone": self.phone or "",
            "location": self.location or "",
            "headline": self.headline or "",
            "skills": self.skills or "",
            "experience_years": self.experience_years or 0,
            "bio": self.bio or "",
            "resume_filename": self.resume_filename,
            "has_resume": bool(self.resume_path),
            "resume_url": f"/api/resumes/{self.resume_path}" if self.resume_path else None,
            "updated_at": self.updated_at.isoformat() if self.updated_at else None,
        }


class TokenBlocklist(db.Model):
    """Stores revoked JWT token identifiers (JTIs) on user logout."""

    __tablename__ = "token_blocklist"

    id = db.Column(db.Integer, primary_key=True, autoincrement=True)
    jti = db.Column(db.String(64), nullable=False, unique=True, index=True)
    user_id = db.Column(db.Integer, nullable=False)
    created_at = db.Column(db.DateTime, default=utcnow, nullable=False)
