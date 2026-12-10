import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { candidateApi } from '../../api/candidateApi';
import { extractErrorMessage, formatDate, parseSkills } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function CandidateDashboardPage() {
  const [profile, setProfile] = useState(null);
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([candidateApi.getProfile(), candidateApi.getApplications()])
      .then(([profileRes, appsRes]) => {
        setProfile(profileRes.profile);
        setApplications(appsRes.applications || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading your dashboard..." />;

  const activeCount = applications.filter(
    (app) => !['Rejected', 'Hired'].includes(app.status)
  ).length;
  const shortlistedCount = applications.filter((app) =>
    ['Shortlisted', 'Interview', 'Hired'].includes(app.status)
  ).length;

  const skillsList = parseSkills(profile?.skills);
  const completionChecks = [
    Boolean(profile?.headline),
    Boolean(profile?.location),
    skillsList.length > 0,
    Boolean(profile?.has_resume),
  ];
  const completionPercent = Math.round(
    (completionChecks.filter(Boolean).length / completionChecks.length) * 100
  );

  return (
    <div className="container py-4">
      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">Welcome, {profile?.full_name || 'Job Seeker'}</h2>
          <p className="text-muted mb-0">
            Track your applications, keep your resume updated, and discover new roles.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/candidate/profile" className="btn btn-outline-primary">
            <i className="bi bi-person-badge me-1" />
            Profile &amp; Resume
          </Link>
          <Link to="/jobs" className="btn btn-primary">
            <i className="bi bi-search me-1" />
            Browse Jobs
          </Link>
        </div>
      </div>

      <AlertMessage message={error} onClose={() => setError('')} />

      <div className="row g-3 mb-4">
        <div className="col-sm-4">
          <div className="jp-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="stat-card-icon bg-primary-subtle text-primary">
              <i className="bi bi-send-check" />
            </div>
            <div>
              <div className="text-muted small">Total Applications</div>
              <div className="fs-4 fw-bold">{applications.length}</div>
            </div>
          </div>
        </div>

        <div className="col-sm-4">
          <div className="jp-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="stat-card-icon bg-warning-subtle text-warning-emphasis">
              <i className="bi bi-hourglass-split" />
            </div>
            <div>
              <div className="text-muted small">In Progress</div>
              <div className="fs-4 fw-bold">{activeCount}</div>
            </div>
          </div>
        </div>

        <div className="col-sm-4">
          <div className="jp-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="stat-card-icon bg-success-subtle text-success">
              <i className="bi bi-star" />
            </div>
            <div>
              <div className="text-muted small">Shortlisted / Interview</div>
              <div className="fs-4 fw-bold">{shortlistedCount}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="jp-card p-4 h-100 d-flex flex-column">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <h5 className="fw-bold mb-0">Profile &amp; Resume Status</h5>
              <span className="badge bg-primary-subtle text-primary">
                {completionPercent}%
              </span>
            </div>

            <div className="progress mb-3" style={{ height: '7px' }}>
              <div
                className={`progress-bar ${
                  completionPercent === 100 ? 'bg-success' : 'bg-primary'
                }`}
                role="progressbar"
                style={{ width: `${completionPercent}%` }}
                aria-valuenow={completionPercent}
                aria-valuemin="0"
                aria-valuemax="100"
              />
            </div>

            <p className="small text-muted mb-2">
              <strong>Headline:</strong> {profile?.headline || 'Not set'}
            </p>
            <p className="small text-muted mb-2">
              <strong>Location:</strong> {profile?.location || 'Not set'}
            </p>
            <p className="small text-muted mb-3">
              <strong>Resume:</strong>{' '}
              {profile?.has_resume ? (
                <span className="text-success fw-medium">
                  <i className="bi bi-check-circle-fill me-1" />
                  {profile.resume_filename}
                </span>
              ) : (
                <span className="text-danger">Not uploaded yet</span>
              )}
            </p>

            {skillsList.length > 0 && (
              <div className="d-flex flex-wrap gap-1 mb-3">
                {skillsList.slice(0, 6).map((skill) => (
                  <span key={skill} className="skill-chip">
                    {skill}
                  </span>
                ))}
              </div>
            )}

            <Link
              to="/candidate/profile"
              className="btn btn-outline-primary btn-sm w-100 mt-auto"
            >
              Update Profile &amp; Resume
            </Link>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="jp-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Recent Applications</h5>
              <Link to="/candidate/applications" className="small text-decoration-none">
                View All
              </Link>
            </div>

            {applications.length === 0 ? (
              <div className="text-muted small py-3">
                You haven&apos;t applied to any jobs yet.{' '}
                <Link to="/jobs">Start exploring openings</Link>.
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {applications.slice(0, 5).map((app) => (
                  <div
                    key={app.id}
                    className="list-group-item px-0 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2"
                  >
                    <div>
                      <Link
                        to={`/jobs/${app.job_id}`}
                        className="fw-semibold text-decoration-none text-dark d-block"
                      >
                        {app.job?.title || `Job #${app.job_id}`}
                      </Link>
                      <span className="small text-muted">
                        {app.job?.company_name} • Applied {formatDate(app.applied_at)}
                      </span>
                    </div>
                    <StatusBadge status={app.status} />
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
