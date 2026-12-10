import { useState } from 'react';
import { EMPLOYMENT_TYPES, JOB_STATUSES } from '../../utils/constants';

const DEFAULT_FORM = {
  title: '',
  location: '',
  employment_type: 'Full-time',
  status: 'Open',
  salary_min: '',
  salary_max: '',
  skills_required: '',
  description: '',
  requirements: '',
};

export default function JobForm({
  initialData = null,
  onSubmit,
  submitting = false,
  submitLabel = 'Publish Job',
}) {
  const [form, setForm] = useState({
    ...DEFAULT_FORM,
    ...(initialData || {}),
    salary_min: initialData?.salary_min ?? '',
    salary_max: initialData?.salary_max ?? '',
  });
  const [validationError, setValidationError] = useState('');

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (
      form.salary_min !== '' &&
      form.salary_max !== '' &&
      Number(form.salary_min) > Number(form.salary_max)
    ) {
      setValidationError('Minimum salary cannot be greater than maximum salary.');
      return;
    }

    onSubmit({
      ...form,
      salary_min: form.salary_min === '' ? null : Number(form.salary_min),
      salary_max: form.salary_max === '' ? null : Number(form.salary_max),
    });
  };

  return (
    <form onSubmit={handleSubmit} className="jp-card p-4">
      {validationError && (
        <div className="alert alert-danger">{validationError}</div>
      )}

      <div className="row g-3">
        <div className="col-md-8">
          <label className="form-label fw-medium">Job Title *</label>
          <input
            type="text"
            name="title"
            className="form-control"
            placeholder="e.g. Full Stack Software Engineer"
            value={form.title}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-md-4">
          <label className="form-label fw-medium">Employment Type *</label>
          <select
            name="employment_type"
            className="form-select"
            value={form.employment_type}
            onChange={handleChange}
            required
          >
            {EMPLOYMENT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </div>

        <div className="col-md-6">
          <label className="form-label fw-medium">Location *</label>
          <input
            type="text"
            name="location"
            className="form-control"
            placeholder="e.g. New York, NY or Remote"
            value={form.location}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-md-3">
          <label className="form-label fw-medium">Min Salary ($)</label>
          <input
            type="number"
            min="0"
            name="salary_min"
            className="form-control"
            placeholder="80000"
            value={form.salary_min}
            onChange={handleChange}
          />
        </div>

        <div className="col-md-3">
          <label className="form-label fw-medium">Max Salary ($)</label>
          <input
            type="number"
            min="0"
            name="salary_max"
            className="form-control"
            placeholder="120000"
            value={form.salary_max}
            onChange={handleChange}
          />
        </div>

        <div className="col-md-8">
          <label className="form-label fw-medium">Required Skills *</label>
          <input
            type="text"
            name="skills_required"
            className="form-control"
            placeholder="e.g. React, Python, Flask, MySQL"
            value={form.skills_required}
            onChange={handleChange}
            required
          />
          <div className="form-text">Separate multiple skills with commas.</div>
        </div>

        <div className="col-md-4">
          <label className="form-label fw-medium">Job Status</label>
          <select
            name="status"
            className="form-select"
            value={form.status}
            onChange={handleChange}
          >
            {JOB_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div className="col-12">
          <label className="form-label fw-medium">Job Description *</label>
          <textarea
            name="description"
            rows="5"
            className="form-control"
            placeholder="Describe the role, responsibilities, and team..."
            value={form.description}
            onChange={handleChange}
            required
          />
        </div>

        <div className="col-12">
          <label className="form-label fw-medium">Requirements & Qualifications</label>
          <textarea
            name="requirements"
            rows="4"
            className="form-control"
            placeholder="List preferred experience, education, or qualifications..."
            value={form.requirements}
            onChange={handleChange}
          />
        </div>
      </div>

      <div className="mt-4 d-flex justify-content-end">
        <button type="submit" className="btn btn-primary px-4" disabled={submitting}>
          {submitting ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
}
