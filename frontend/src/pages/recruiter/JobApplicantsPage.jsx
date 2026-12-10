import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { recruiterApi } from '../../api/recruiterApi';
import { APPLICATION_STATUSES } from '../../utils/constants';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import ApplicantRow from '../../components/applications/ApplicantRow';

export default function JobApplicantsPage() {
  const { jobId } = useParams();
  const [job, setJob] = useState(null);
  const [applications, setApplications] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const fetchApplicants = useCallback(
    async (filterStatus) => {
      setLoading(true);
      setError('');
      try {
        const data = await recruiterApi.getJobApplications(jobId, filterStatus);
        setJob(data.job);
        setApplications(data.applications || []);
      } catch (err) {
        setError(extractErrorMessage(err, 'Failed to load applicants.'));
      } finally {
        setLoading(false);
      }
    },
    [jobId]
  );

  useEffect(() => {
    fetchApplicants(statusFilter);
  }, [fetchApplicants, statusFilter]);

  const handleUpdateStatus = async (applicationId, payload) => {
    setError('');
    setSuccess('');
    try {
      const res = await applicationApi.updateStatus(applicationId, payload);
      setApplications((prev) =>
        prev.map((app) => (app.id === applicationId ? res.application : app))
      );
      setSuccess('Application status updated.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update status.'));
    }
  };

  const handleDownloadResume = async (resumeUrl, resumeFilename) => {
    try {
      await applicationApi.downloadResumeFile(
        resumeUrl,
        resumeFilename || 'candidate_resume.pdf'
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download resume.'));
    }
  };

  return (
    <div className="container py-4">
      <div className="mb-3">
        <Link to="/recruiter/jobs" className="text-decoration-none small">
          <i className="bi bi-arrow-left me-1" />
          Back to Manage Jobs
        </Link>
      </div>

      <div className="d-flex flex-wrap justify-content-between align-items-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">
            Applicants {job ? `for ${job.title}` : ''}
          </h2>
          <p className="text-muted mb-0">
            Review resumes, update pipeline status, and record interview notes.
          </p>
        </div>

        <div style={{ minWidth: '220px' }}>
          <select
            className="form-select"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
          >
            <option value="">All Statuses</option>
            {APPLICATION_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>
      </div>

      <AlertMessage message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      {loading ? (
        <LoadingSpinner message="Loading applicants..." />
      ) : applications.length === 0 ? (
        <div className="jp-card p-5 text-center text-muted">
          No applicants match the selected filter yet.
        </div>
      ) : (
        applications.map((app) => (
          <ApplicantRow
            key={app.id}
            application={app}
            onUpdateStatus={handleUpdateStatus}
            onDownloadResume={handleDownloadResume}
          />
        ))
      )}
    </div>
  );
}
