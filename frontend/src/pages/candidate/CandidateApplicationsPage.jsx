import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { candidateApi } from '../../api/candidateApi';
import { extractErrorMessage, formatDate, formatSalary } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function CandidateApplicationsPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    candidateApi
      .getApplications()
      .then((data) => setApplications(data.applications || []))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load applications.')))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <LoadingSpinner message="Loading your applications..." />;

  return (
    <div className="container py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h2 className="fw-bold mb-1">My Job Applications</h2>
          <p className="text-muted mb-0">
            Track real-time application statuses from recruiters.
          </p>
        </div>
        <Link to="/jobs" className="btn btn-outline-primary btn-sm">
          Find More Jobs
        </Link>
      </div>

      <AlertMessage message={error} onClose={() => setError('')} />

      {applications.length === 0 ? (
        <div className="jp-card p-5 text-center">
          <h5 className="fw-semibold">No applications yet</h5>
          <p className="text-muted mb-3">
            Explore open positions and submit your first application.
          </p>
          <Link to="/jobs" className="btn btn-primary btn-sm">
            Browse Open Jobs
          </Link>
        </div>
      ) : (
        <div className="jp-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Job Title</th>
                  <th>Company</th>
                  <th>Location &amp; Type</th>
                  <th>Salary</th>
                  <th>Applied On</th>
                  <th>Resume Used</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applications.map((app) => (
                  <tr key={app.id}>
                    <td>
                      <Link
                        to={`/jobs/${app.job_id}`}
                        className="fw-semibold text-decoration-none"
                      >
                        {app.job?.title || `Job #${app.job_id}`}
                      </Link>
                    </td>
                    <td>{app.job?.company_name || '—'}</td>
                    <td className="small text-muted">
                      {app.job?.location} ({app.job?.employment_type})
                    </td>
                    <td className="small">
                      {formatSalary(app.job?.salary_min, app.job?.salary_max)}
                    </td>
                    <td className="small text-muted">{formatDate(app.applied_at)}</td>
                    <td className="small">{app.resume_filename}</td>
                    <td>
                      <StatusBadge status={app.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
