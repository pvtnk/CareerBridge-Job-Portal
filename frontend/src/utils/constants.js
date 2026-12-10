export const EMPLOYMENT_TYPES = [
  'Full-time',
  'Part-time',
  'Contract',
  'Internship',
  'Remote',
];

export const JOB_STATUSES = ['Open', 'Closed'];

export const APPLICATION_STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Hired',
  'Rejected',
];

export const STATUS_BADGE_MAP = {
  Applied: 'bg-primary-subtle text-primary border border-primary-subtle',
  'Under Review': 'bg-info-subtle text-info-emphasis border border-info-subtle',
  Shortlisted: 'bg-warning-subtle text-warning-emphasis border border-warning-subtle',
  Interview: 'bg-purple-subtle text-primary-emphasis border border-primary-subtle',
  Hired: 'bg-success-subtle text-success border border-success-subtle',
  Rejected: 'bg-danger-subtle text-danger border border-danger-subtle',
  Open: 'bg-success-subtle text-success border border-success-subtle',
  Closed: 'bg-secondary-subtle text-secondary border border-secondary-subtle',
};
