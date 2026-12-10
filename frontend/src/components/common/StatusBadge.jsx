import { STATUS_BADGE_MAP } from '../../utils/constants';

export default function StatusBadge({ status }) {
  const badgeClass =
    STATUS_BADGE_MAP[status] || 'bg-secondary-subtle text-secondary';
  return (
    <span className={`badge rounded-pill px-3 py-2 fw-medium ${badgeClass}`}>
      {status}
    </span>
  );
}
