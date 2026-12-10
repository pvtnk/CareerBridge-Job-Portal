export function formatSalary(minSalary, maxSalary) {
  const fmt = (val) =>
    new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    }).format(val);

  if (minSalary && maxSalary) {
    return `${fmt(minSalary)} - ${fmt(maxSalary)}`;
  }
  if (minSalary) {
    return `From ${fmt(minSalary)}`;
  }
  if (maxSalary) {
    return `Up to ${fmt(maxSalary)}`;
  }
  return 'Salary not disclosed';
}

export function formatDate(isoString) {
  if (!isoString) return '—';
  return new Date(isoString).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function parseSkills(skillsText) {
  if (!skillsText) return [];
  return skillsText
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

export function extractErrorMessage(err, fallback = 'Something went wrong.') {
  const data = err?.response?.data;
  if (!data) return err?.message || fallback;
  if (data.details?.missing_fields?.length) {
    return `${data.error} (${data.details.missing_fields.join(', ')})`;
  }
  if (typeof data.details === 'string') {
    return `${data.error}: ${data.details}`;
  }
  return data.error || fallback;
}
