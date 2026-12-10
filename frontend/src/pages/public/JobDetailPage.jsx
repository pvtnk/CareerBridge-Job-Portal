import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { applicationApi } from '../../api/applicationApi';
import { jobApi } from '../../api/jobApi';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage, formatDate, formatSalary, parseSkills } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import StatusBadge from '../../components/common/StatusBadge';
import ApplyModal from '../../components/applications/ApplyModal';

export default function JobDetailPage() {
  const { jobId } = useParams();
  const navigate = useNavigate();
  const { isAuthenticated, user } = useAuth();

  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');

  const [showApplyModal, setShowApplyModal] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applyError, setApplyError] = useState('');

  useEffect(() => {
    setLoading(true);
    jobApi
      .getJobById(jobId)
      .then((data) => setJob(data.job))
      .catch((err) => setError(extractErrorMessage(err, 'Unable to load job details.')))
      .finally(() => setLoading(false));
  }, [jobId]);

  const handleOpenApply = () => {
    if (!isAuthenticated) {
      navigate('/login');
      return;
    }
    setApplyError('');
    setShowApplyModal(true);
  };

  const handleApplySubmit = async (coverLetter) => {
    setApplying(true);
    setApplyError('');
    try {
      await applicationApi.applyToJob(job.id, coverLetter);
      setJob((prev) => ({
        ...prev,
        has_applied: true,
        application_status: 'Applied',
      }));
      setShowApplyModal(false);
      setSuccessMsg('Your application has been submitted successfully!');
    } catch (err) {
      setApplyError(extractErrorMessage(err, 'Failed to submit application.'));
    } finally {
      setApplying(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading job details..." />;

  if (error || !job) {
    return (
      <div className="container py-5">
        <AlertMessage message={error || 'Job not found.'} />
        <Link to="/jobs" className="btn btn-outline-primary btn-sm">
          Back to Jobs
        </Link>
      </div>
    );
  }

  const skills = parseSkills(job.skills_required);
  const resumeFilename = user?.candidate_profile?.resume_filename || '';

  return (
    <div className="container py-4">
      <div className="mb-3">
        <Link to="/jobs" className="text-decoration-none small">
          <i className="bi bi-arrow-left me-1" />
          Back to All Jobs
        </Link>
      </div>

      <AlertMessage type="success" message={successMsg} onClose={() => setSuccessMsg('')} />

      <div className="row g-4">
        <div className="col-lg-8">
          <div className="jp-card p-4 mb-4">
            <div className="d-flex flex-wrap justify-content-between align-items-start gap-3 mb-3">
              <div>
                <h2 className="fw-bold mb-1">{job.title}</h2>
                <div className="text-muted d-flex flex-wrap gap-3 small">
                  {job.company && (
                    <Link
                      to={`/companies/${job.company.id}`}
                      className="text-decoration-none fw-semibold text-primary"
                    >
                      <i className="bi bi-building me-1" />
                      {job.company.company_name}
                    </Link>
                  )}
                  <span>
                    <i className="bi bi-geo-alt me-1" />
                    {job.location}
                  </span>
                  <span>
                    <i className="bi bi-clock me-1" />
                    {job.employment_type}
                  </span>
                  <span>
                    <i className="bi bi-calendar3 me-1" />
                    Posted {formatDate(job.created_at)}
                  </span>
                </div>
              </div>
              <StatusBadge status={job.status} />
            </div>

            <div className="p-3 bg-light rounded border mb-4 d-flex flex-wrap justify-content-between align-items-center gap-2">
              <div>
                <span className="small text-muted d-block">Compensation</span>
                <strong className="fs-5">{formatSalary(job.salary_min, job.salary_max)}</strong>
              </div>

              {(!isAuthenticated || user?.role === 'candidate') && (
                <div>
                  {job.has_applied ? (
                    <div className="d-flex align-items-center gap-2">
                      <span className="text-success fw-semibold small">
                        <i className="bi bi-check-circle-fill me-1" />
                        Applied
                      </span>
                      {job.application_status && (
                        <StatusBadge status={job.application_status} />
                      )}
                    </div>
                  ) : job.status === 'Open' ? (
                    <button
                      type="button"
                      className="btn btn-primary px-4"
                      onClick={handleOpenApply}
                    >
                      {isAuthenticated ? 'Apply Now' : 'Log In to Apply'}
                    </button>
                  ) : (
                    <span className="text-muted small">Applications closed</span>
                  )}
                </div>
              )}
            </div>

            <h5 className="fw-semibold mb-2">Required Skills</h5>
            <div className="d-flex flex-wrap gap-2 mb-4">
              {skills.map((skill) => (
                <span key={skill} className="skill-chip">
                  {skill}
                </span>
              ))}
            </div>

            <h5 className="fw-semibold mb-2">Job Description</h5>
            <p className="text-secondary mb-4" style={{ whiteSpace: 'pre-line' }}>
              {job.description}
            </p>

            {job.requirements && (
              <>
                <h5 className="fw-semibold mb-2">Requirements &amp; Qualifications</h5>
                <p className="text-secondary mb-0" style={{ whiteSpace: 'pre-line' }}>
                  {job.requirements}
                </p>
              </>
            )}
          </div>
        </div>

        <div className="col-lg-4">
          {job.company && (
            <div className="jp-card p-4">
              <h5 className="fw-bold mb-3">About {job.company.company_name}</h5>
              <ul className="list-unstyled small text-secondary mb-3 d-grid gap-2">
                {job.company.industry && (
                  <li>
                    <strong className="text-dark">Industry:</strong> {job.company.industry}
                  </li>
                )}
                {job.company.location && (
                  <li>
                    <strong className="text-dark">Headquarters:</strong> {job.company.location}
                  </li>
                )}
                {job.company.company_size && (
                  <li>
                    <strong className="text-dark">Company Size:</strong> {job.company.company_size}
                  </li>
                )}
                {job.company.website && (
                  <li>
                    <strong className="text-dark">Website:</strong>{' '}
                    <a href={job.company.website} target="_blank" rel="noreferrer">
                      {job.company.website}
                    </a>
                  </li>
                )}
              </ul>
              {job.company.description && (
                <p className="small text-secondary mb-3">{job.company.description}</p>
              )}
              <Link
                to={`/companies/${job.company.id}`}
                className="btn btn-outline-primary btn-sm w-100"
              >
                View Company Profile &amp; Open Roles
              </Link>
            </div>
          )}
        </div>
      </div>

      <ApplyModal
        show={showApplyModal}
        onClose={() => setShowApplyModal(false)}
        jobTitle={job.title}
        resumeFilename={resumeFilename}
        onSubmit={handleApplySubmit}
        submitting={applying}
        error={applyError}
      />
    </div>
  );
}
