import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { jobApi } from '../../api/jobApi';
import { recruiterApi } from '../../api/recruiterApi';
import { extractErrorMessage, formatDate, formatSalary } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';

export default function ManageJobsPage() {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const loadJobs = () => {
    setLoading(true);
    recruiterApi
      .getJobs()
      .then((data) => setJobs(data.jobs || []))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load jobs.')))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadJobs();
  }, []);

  const handleDelete = async (jobId, title) => {
    if (!window.confirm(`Delete "${title}"? This will also remove its applications.`)) {
      return;
    }
    setError('');
    setSuccess('');
    try {
      await jobApi.deleteJob(jobId);
      setJobs((prev) => prev.filter((job) => job.id !== jobId));
      setSuccess('Job deleted successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to delete job.'));
    }
  };

  if (loading) return <LoadingSpinner message="Loading your job postings..." />;

  return (
    <div className="container py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-2">
        <div>
          <h2 className="fw-bold mb-1">Manage Job Postings</h2>
          <p className="text-muted mb-0">
            Edit listings, review applicants, or close filled positions.
          </p>
        </div>
        <Link to="/recruiter/jobs/new" className="btn btn-primary">
          <i className="bi bi-plus-lg me-1" />
          Post New Job
        </Link>
      </div>

      <AlertMessage message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {jobs.length === 0 ? (
        <div className="jp-card p-5 text-center">
          <h5 className="fw-semibold">No jobs posted yet</h5>
          <p className="text-muted mb-3">
            Create your first job listing to start receiving applications.
          </p>
          <Link to="/recruiter/jobs/new" className="btn btn-primary btn-sm">
            Post a Job
          </Link>
        </div>
      ) : (
        <div className="jp-card overflow-hidden">
          <div className="table-responsive">
            <table className="table table-hover align-middle mb-0">
              <thead className="table-light">
                <tr>
                  <th>Title</th>
                  <th>Location &amp; Type</th>
                  <th>Salary</th>
                  <th>Status</th>
                  <th>Applicants</th>
                  <th>Posted</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {jobs.map((job) => (
                  <tr key={job.id}>
                    <td>
                      <Link
                        to={`/jobs/${job.id}`}
                        className="fw-semibold text-decoration-none"
                      >
                        {job.title}
                      </Link>
                    </td>
                    <td className="small text-muted">
                      {job.location} • {job.employment_type}
                    </td>
                    <td className="small">
                      {formatSalary(job.salary_min, job.salary_max)}
                    </td>
                    <td>
                      <StatusBadge status={job.status} />
                    </td>
                    <td>
                      <Link
                        to={`/recruiter/jobs/${job.id}/applications`}
                        className="btn btn-outline-primary btn-sm"
                      >
                        Applicants ({job.applicant_count ?? 0})
                      </Link>
                    </td>
                    <td className="small text-muted">{formatDate(job.created_at)}</td>
                    <td className="text-end">
                      <div className="btn-group btn-group-sm">
                        <Link
                          to={`/recruiter/jobs/${job.id}/edit`}
                          className="btn btn-outline-secondary"
                        >
                          Edit
                        </Link>
                        <button
                          type="button"
                          className="btn btn-outline-danger"
                          onClick={() => handleDelete(job.id, job.title)}
                        >
                          Delete
                        </button>
                      </div>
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
