import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { jobApi } from '../../api/jobApi';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import JobForm from '../../components/jobs/JobForm';

export default function CreateEditJobPage() {
  const { jobId } = useParams();
  const isEditMode = Boolean(jobId);
  const navigate = useNavigate();

  const [initialData, setInitialData] = useState(null);
  const [loading, setLoading] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isEditMode) return;
    setLoading(true);
    jobApi
      .getJobById(jobId)
      .then((data) => setInitialData(data.job))
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load job.')))
      .finally(() => setLoading(false));
  }, [isEditMode, jobId]);

  const handleSubmit = async (payload) => {
    setError('');
    setSubmitting(true);
    try {
      if (isEditMode) {
        await jobApi.updateJob(jobId, payload);
      } else {
        await jobApi.createJob(payload);
      }
      navigate('/recruiter/jobs');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save job posting.'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading job details..." />;

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-9">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h2 className="fw-bold mb-1">
                {isEditMode ? 'Edit Job Posting' : 'Post a New Job'}
              </h2>
              <p className="text-muted mb-0">
                Provide clear skills, salary, and requirements to attract qualified candidates.
              </p>
            </div>
            <Link to="/recruiter/jobs" className="btn btn-outline-secondary btn-sm">
              Back to Manage Jobs
            </Link>
          </div>

          <AlertMessage message={error} onClose={() => setError('')} />

          {(!isEditMode || initialData) && (
            <JobForm
              initialData={initialData}
              onSubmit={handleSubmit}
              submitting={submitting}
              submitLabel={isEditMode ? 'Update Job' : 'Publish Job'}
            />
          )}
        </div>
      </div>
    </div>
  );
}
