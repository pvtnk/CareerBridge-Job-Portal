import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

export default function Navbar() {
  const { isAuthenticated, user, logout } = useAuth();
  const navigate = useNavigate();
  const [loggingOut, setLoggingOut] = useState(false);

  const handleLogout = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await logout();
      navigate('/login', { replace: true });
    } finally {
      setLoggingOut(false);
    }
  };

  return (
    <nav className="navbar navbar-expand-lg bg-white border-bottom sticky-top py-2">
      <div className="container">
        <Link className="navbar-brand d-flex align-items-center gap-2 fw-bold" to="/">
          <span className="navbar-brand-badge">CB</span>
          <span>CareerBridge</span>
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#mainNavbar"
          aria-controls="mainNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon" />
        </button>

        <div className="collapse navbar-collapse" id="mainNavbar">
          <ul className="navbar-nav me-auto mb-2 mb-lg-0">
            <li className="nav-item">
              <NavLink className="nav-link" to="/jobs">
                Browse Jobs
              </NavLink>
            </li>

            {isAuthenticated && user?.role === 'candidate' && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/candidate/dashboard">
                    Dashboard
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/candidate/applications">
                    My Applications
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/candidate/profile">
                    Profile & Resume
                  </NavLink>
                </li>
              </>
            )}

            {isAuthenticated && user?.role === 'recruiter' && (
              <>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/recruiter/dashboard">
                    Dashboard
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/recruiter/jobs">
                    Manage Jobs
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/recruiter/jobs/new">
                    Post a Job
                  </NavLink>
                </li>
                <li className="nav-item">
                  <NavLink className="nav-link" to="/recruiter/company">
                    Company Profile
                  </NavLink>
                </li>
              </>
            )}
          </ul>

          <div className="d-flex align-items-center gap-2">
            {!isAuthenticated ? (
              <>
                <Link to="/login" className="btn btn-outline-primary btn-sm px-3">
                  Log In
                </Link>
                <Link to="/register" className="btn btn-primary btn-sm px-3">
                  Register
                </Link>
              </>
            ) : (
              <>
                <span className="text-muted small d-none d-md-inline me-1">
                  <i className="bi bi-person-circle me-1" />
                  {user.full_name}{' '}
                  <span className="badge bg-light text-dark border text-capitalize">
                    {user.role}
                  </span>
                </span>
                <button
                  type="button"
                  className="btn btn-outline-secondary btn-sm"
                  onClick={handleLogout}
                  disabled={loggingOut}
                >
                  {loggingOut ? 'Logging out...' : 'Log Out'}
                </button>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
