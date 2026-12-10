import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { recruiterApi } from '../../api/recruiterApi';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage, formatDate } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function RecruiterDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    recruiterApi
      .getDashboard()
      .then((res) => setData(res))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load dashboard.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading recruiter dashboard..." />;

  const stats = data?.stats || {
    total_jobs: 0,
    open_jobs: 0,
    closed_jobs: 0,
    total_applications: 0,
    status_breakdown: {},
  };
  const recentApplications = data?.recent_applications || [];
  const company = user?.company_profile;

  return (
    <div className="container py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">
            Recruiter Dashboard{company?.company_name ? ` — ${company.company_name}` : ''}
          </h2>
          <p className="text-muted mb-0">
            Monitor your job postings, applicant pipeline, and hiring progress.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Link to="/recruiter/jobs" className="btn btn-outline-secondary">
            Manage Jobs
          </Link>
          <Link to="/recruiter/company" className="btn btn-outline-primary">
            Company Profile
          </Link>
          <Link to="/recruiter/jobs/new" className="btn btn-primary">
            <i className="bi bi-plus-lg me-1" />
            Post a Job
          </Link>
        </div>
      </div>

      {!company && (
        <div className="alert alert-warning d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <span>
            Complete your company profile before publishing job openings.
          </span>
          <Link to="/recruiter/company" className="btn btn-warning btn-sm fw-semibold">
            Create Company Profile
          </Link>
        </div>
      )}

      <AlertMessage message={error} onClose={() => setError('')} />

      <div className="row g-3 mb-4">
        <div className="col-6 col-lg-3">
          <Link to="/recruiter/jobs" className="jp-card jp-card-hover p-4 d-flex align-items-center gap-3 text-decoration-none text-dark h-100">
            <div className="stat-card-icon bg-primary-subtle text-primary flex-shrink-0">
              <i className="bi bi-briefcase" />
            </div>
            <div>
              <div className="text-muted small">Total Jobs</div>
              <div className="fs-4 fw-bold">{stats.total_jobs}</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-lg-3">
          <Link to="/recruiter/jobs" className="jp-card jp-card-hover p-4 d-flex align-items-center gap-3 text-decoration-none text-dark h-100">
            <div className="stat-card-icon bg-success-subtle text-success flex-shrink-0">
              <i className="bi bi-check2-circle" />
            </div>
            <div>
              <div className="text-muted small">Open Jobs</div>
              <div className="fs-4 fw-bold">{stats.open_jobs}</div>
            </div>
          </Link>
        </div>

        <div className="col-6 col-lg-3">
          <div className="jp-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="stat-card-icon bg-info-subtle text-info-emphasis flex-shrink-0">
              <i className="bi bi-people" />
            </div>
            <div>
              <div className="text-muted small">Total Applicants</div>
              <div className="fs-4 fw-bold">{stats.total_applications}</div>
            </div>
          </div>
        </div>

        <div className="col-6 col-lg-3">
          <div className="jp-card p-4 d-flex align-items-center gap-3 h-100">
            <div className="stat-card-icon bg-warning-subtle text-warning-emphasis flex-shrink-0">
              <i className="bi bi-star" />
            </div>
            <div>
              <div className="text-muted small">Shortlisted</div>
              <div className="fs-4 fw-bold">
                {(stats.status_breakdown?.Shortlisted || 0) +
                  (stats.status_breakdown?.Interview || 0)}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="row g-4">
        <div className="col-lg-4">
          <div className="jp-card p-4 h-100">
            <h5 className="fw-bold mb-3">Pipeline Breakdown</h5>
            <ul className="list-group list-group-flush">
              {Object.entries(stats.status_breakdown || {}).map(([status, count]) => (
                <li
                  key={status}
                  className="list-group-item px-0 d-flex justify-content-between align-items-center"
                >
                  <StatusBadge status={status} />
                  <span className="fw-semibold">{count}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="col-lg-8">
          <div className="jp-card p-4 h-100">
            <div className="d-flex justify-content-between align-items-center mb-3">
              <h5 className="fw-bold mb-0">Recent Applications</h5>
              <Link to="/recruiter/jobs" className="small text-decoration-none">
                Manage All Jobs
              </Link>
            </div>

            {recentApplications.length === 0 ? (
              <div className="text-muted small py-3">
                No applications received yet. Post a job to start receiving candidates!
              </div>
            ) : (
              <div className="list-group list-group-flush">
                {recentApplications.map((app) => (
                  <div
                    key={app.id}
                    className="list-group-item px-0 d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2"
                  >
                    <div>
                      <div className="fw-semibold">{app.candidate?.full_name}</div>
                      <div className="small text-muted">
                        Applied for{' '}
                        <Link
                          to={`/recruiter/jobs/${app.job_id}/applications`}
                          className="text-decoration-none fw-medium"
                        >
                          {app.job?.title}
                        </Link>{' '}
                        • {formatDate(app.applied_at)}
                      </div>
                    </div>
                    <div className="d-flex align-items-center gap-2">
                      <StatusBadge status={app.status} />
                      <Link
                        to={`/recruiter/jobs/${app.job_id}/applications`}
                        className="btn btn-outline-primary btn-sm"
                      >
                        Review
                      </Link>
                    </div>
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
