import { Link } from 'react-router-dom';
import { formatDate, formatSalary, parseSkills } from '../../utils/formatters';
import StatusBadge from '../common/StatusBadge';

export default function JobCard({ job }) {
  const skills = parseSkills(job.skills_required).slice(0, 5);

  return (
    <div className="jp-card jp-card-hover p-4 mb-3">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-start gap-2">
        <div>
          <Link
            to={`/jobs/${job.id}`}
            className="h5 text-decoration-none text-dark fw-semibold d-block mb-1"
          >
            {job.title}
          </Link>
          <div className="text-muted small d-flex flex-wrap align-items-center gap-3">
            {job.company && (
              <Link
                to={`/companies/${job.company.id}`}
                className="text-decoration-none text-primary fw-medium"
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
              <i className="bi bi-cash-stack me-1" />
              {formatSalary(job.salary_min, job.salary_max)}
            </span>
          </div>
        </div>
        <div className="d-flex align-items-center gap-2">
          <span className="badge bg-light text-dark border px-3 py-2">
            {job.employment_type}
          </span>
          <StatusBadge status={job.status} />
        </div>
      </div>

      <p className="text-secondary small mt-3 mb-3">
        {job.description.length > 180
          ? `${job.description.slice(0, 180)}...`
          : job.description}
      </p>

      <div className="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3">
        <div className="d-flex flex-wrap gap-2">
          {skills.map((skill) => (
            <span key={skill} className="skill-chip">
              {skill}
            </span>
          ))}
        </div>
        <div className="d-flex align-items-center gap-3 ms-sm-auto">
          <span className="text-muted small">Posted {formatDate(job.created_at)}</span>
          <Link to={`/jobs/${job.id}`} className="btn btn-outline-primary btn-sm">
            View Details
          </Link>
        </div>
      </div>
    </div>
  );
}
