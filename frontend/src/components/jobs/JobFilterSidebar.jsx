import { EMPLOYMENT_TYPES } from '../../utils/constants';

export default function JobFilterSidebar({ filters, onChange, onApply, onReset }) {
  const handleInput = (e) => {
    const { name, value } = e.target;
    onChange({ ...filters, [name]: value });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onApply();
  };

  return (
    <form onSubmit={handleSubmit} className="jp-card p-4 filter-sidebar">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <h6 className="fw-semibold mb-0">Filter Jobs</h6>
        <button
          type="button"
          className="btn btn-link btn-sm p-0 text-decoration-none"
          onClick={onReset}
        >
          Reset
        </button>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-medium">Skills</label>
        <input
          type="text"
          name="skills"
          className="form-control form-control-sm"
          placeholder="e.g. Python, React, MySQL"
          value={filters.skills}
          onChange={handleInput}
        />
        <div className="form-text">Comma-separated skills</div>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-medium">Location</label>
        <input
          type="text"
          name="location"
          className="form-control form-control-sm"
          placeholder="City, State or Remote"
          value={filters.location}
          onChange={handleInput}
        />
      </div>

      <div className="mb-3">
        <label className="form-label small fw-medium">Employment Type</label>
        <select
          name="employment_type"
          className="form-select form-select-sm"
          value={filters.employment_type}
          onChange={handleInput}
        >
          <option value="">All Types</option>
          {EMPLOYMENT_TYPES.map((type) => (
            <option key={type} value={type}>
              {type}
            </option>
          ))}
        </select>
      </div>

      <div className="row g-2 mb-3">
        <div className="col-6">
          <label className="form-label small fw-medium">Min Salary ($)</label>
          <input
            type="number"
            min="0"
            name="salary_min"
            className="form-control form-control-sm"
            placeholder="50000"
            value={filters.salary_min}
            onChange={handleInput}
          />
        </div>
        <div className="col-6">
          <label className="form-label small fw-medium">Max Salary ($)</label>
          <input
            type="number"
            min="0"
            name="salary_max"
            className="form-control form-control-sm"
            placeholder="150000"
            value={filters.salary_max}
            onChange={handleInput}
          />
        </div>
      </div>

      <div className="mb-3">
        <label className="form-label small fw-medium">Sort By</label>
        <select
          name="sort"
          className="form-select form-select-sm"
          value={filters.sort}
          onChange={handleInput}
        >
          <option value="newest">Newest First</option>
          <option value="salary_desc">Highest Salary</option>
          <option value="salary_asc">Lowest Salary</option>
        </select>
      </div>

      <button type="submit" className="btn btn-primary btn-sm w-100">
        Apply Filters
      </button>
    </form>
  );
}
