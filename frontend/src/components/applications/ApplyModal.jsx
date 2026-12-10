import { useState } from 'react';
import { Link } from 'react-router-dom';
import AlertMessage from '../common/AlertMessage';

export default function ApplyModal({
  show,
  onClose,
  jobTitle,
  resumeFilename,
  onSubmit,
  submitting,
  error,
}) {
  const [coverLetter, setCoverLetter] = useState('');

  if (!show) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSubmit(coverLetter);
  };

  return (
    <div
      className="modal d-block"
      tabIndex="-1"
      style={{ backgroundColor: 'rgba(15, 23, 42, 0.55)' }}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <form onSubmit={handleSubmit}>
            <div className="modal-header">
              <h5 className="modal-title">Apply for {jobTitle}</h5>
              <button
                type="button"
                className="btn-close"
                aria-label="Close"
                onClick={onClose}
              />
            </div>

            <div className="modal-body">
              <AlertMessage message={error} />

              <div className="mb-3 p-3 bg-light rounded border">
                <div className="small text-muted mb-1">Attached Resume</div>
                {resumeFilename ? (
                  <div className="d-flex justify-content-between align-items-center">
                    <span className="fw-medium">
                      <i className="bi bi-file-earmark-pdf text-danger me-2" />
                      {resumeFilename}
                    </span>
                    <Link to="/candidate/profile" className="small">
                      Change
                    </Link>
                  </div>
                ) : (
                  <div className="text-danger small">
                    No resume uploaded yet.{' '}
                    <Link to="/candidate/profile" className="fw-semibold">
                      Upload your resume
                    </Link>{' '}
                    before applying.
                  </div>
                )}
              </div>

              <div className="mb-2">
                <label className="form-label fw-medium">
                  Cover Letter / Note (Optional)
                </label>
                <textarea
                  rows="4"
                  className="form-control"
                  placeholder="Share why you are a great fit for this position..."
                  value={coverLetter}
                  onChange={(e) => setCoverLetter(e.target.value)}
                />
              </div>
            </div>

            <div className="modal-footer">
              <button
                type="button"
                className="btn btn-outline-secondary"
                onClick={onClose}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={submitting || !resumeFilename}
              >
                {submitting ? 'Submitting...' : 'Submit Application'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
