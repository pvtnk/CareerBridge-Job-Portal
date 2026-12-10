import { useState } from 'react';
import { APPLICATION_STATUSES } from '../../utils/constants';
import { formatDate, parseSkills } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';

export default function ApplicantRow({
  application,
  onUpdateStatus,
  onDownloadResume,
}) {
  const [status, setStatus] = useState(application.status);
  const [notes, setNotes] = useState(application.recruiter_notes || '');
  const [saving, setSaving] = useState(false);

  const candidate = application.candidate || {};
  const skills = parseSkills(candidate.skills);

  const handleSave = async () => {
    setSaving(true);
    try {
      await onUpdateStatus(application.id, {
        status,
        recruiter_notes: notes,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="jp-card p-4 mb-3">
      <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
        <div className="flex-grow-1">
          <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
            <h5 className="mb-0 fw-semibold">{candidate.full_name}</h5>
            <StatusBadge status={application.status} />
          </div>
          <div className="text-muted small mb-2 d-flex flex-wrap gap-3">
            <span>
              <i className="bi bi-envelope me-1" />
              {candidate.email}
            </span>
            {candidate.phone && (
              <span>
                <i className="bi bi-telephone me-1" />
                {candidate.phone}
              </span>
            )}
            {candidate.location && (
              <span>
                <i className="bi bi-geo-alt me-1" />
                {candidate.location}
              </span>
            )}
            <span>
              <i className="bi bi-calendar3 me-1" />
              Applied {formatDate(application.applied_at)}
            </span>
          </div>

          {candidate.headline && (
            <p className="small fw-medium text-secondary mb-2">{candidate.headline}</p>
          )}

          {skills.length > 0 && (
            <div className="d-flex flex-wrap gap-2 mb-2">
              {skills.map((skill) => (
                <span key={skill} className="skill-chip">
                  {skill}
                </span>
              ))}
            </div>
          )}

          {application.cover_letter && (
            <div className="bg-light rounded p-3 small text-secondary mt-2 border">
              <strong className="d-block text-dark mb-1">Cover Letter:</strong>
              {application.cover_letter}
            </div>
          )}
        </div>

        <div className="d-flex flex-column gap-2" style={{ minWidth: '260px' }}>
          <button
            type="button"
            className="btn btn-outline-primary btn-sm"
            onClick={() =>
              onDownloadResume(application.resume_url, application.resume_filename)
            }
          >
            <i className="bi bi-download me-1" />
            Download Resume ({application.resume_filename})
          </button>

          <div>
            <label className="form-label small fw-medium mb-1">
              Application Status
            </label>
            <select
              className="form-select form-select-sm"
              value={status}
              onChange={(e) => setStatus(e.target.value)}
            >
              {APPLICATION_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="form-label small fw-medium mb-1">
              Recruiter Notes
            </label>
            <textarea
              rows="2"
              className="form-control form-control-sm"
              placeholder="Internal interview notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={handleSave}
            disabled={saving}
          >
            {saving ? 'Updating...' : 'Save Update'}
          </button>
        </div>
      </div>
    </div>
  );
}
