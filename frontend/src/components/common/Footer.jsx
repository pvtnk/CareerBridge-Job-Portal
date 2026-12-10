import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-white border-top py-4 mt-5">
      <div className="container d-flex flex-column flex-md-row justify-content-between align-items-center gap-2">
        <span className="text-muted small">
          © {new Date().getFullYear()} CareerBridge Job Portal. All rights reserved.
        </span>
        <div className="d-flex gap-3 small">
          <Link to="/jobs" className="text-decoration-none text-muted">
            Browse Jobs
          </Link>
          <Link to="/register" className="text-decoration-none text-muted">
            For Candidates
          </Link>
          <Link to="/register?role=recruiter" className="text-decoration-none text-muted">
            For Recruiters
          </Link>
        </div>
      </div>
    </footer>
  );
}
