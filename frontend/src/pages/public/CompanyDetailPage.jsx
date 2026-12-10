import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { jobApi } from '../../api/jobApi';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import JobCard from '../../components/jobs/JobCard';

export default function CompanyDetailPage() {
  const { companyId } = useParams();
  const [company, setCompany] = useState(null);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    setLoading(true);
    jobApi
      .getCompanyProfile(companyId)
      .then((data) => {
        setCompany(data.company);
        setJobs(data.jobs || []);
      })
      .catch((err) => setError(extractErrorMessage(err, 'Company not found.')))
      .finally(() => setLoading(false));
  }, [companyId]);

  if (loading) return <LoadingSpinner message="Loading company profile..." />;

  if (error || !company) {
    return (
      <div className="container py-5">
        <AlertMessage message={error || 'Company not found.'} />
        <Link to="/jobs" className="btn btn-outline-primary btn-sm">
          Back to Jobs
        </Link>
      </div>
    );
  }

  return (
    <div className="container py-4">
      <div className="jp-card p-4 mb-4">
        <h2 className="fw-bold mb-2">{company.company_name}</h2>
        <div className="d-flex flex-wrap gap-3 text-muted small mb-3">
          {company.industry && (
            <span>
              <i className="bi bi-briefcase me-1" />
              {company.industry}
            </span>
          )}
          {company.location && (
            <span>
              <i className="bi bi-geo-alt me-1" />
              {company.location}
            </span>
          )}
          {company.company_size && (
            <span>
              <i className="bi bi-people me-1" />
              {company.company_size}
            </span>
          )}
          {company.website && (
            <a href={company.website} target="_blank" rel="noreferrer">
              <i className="bi bi-globe me-1" />
              {company.website}
            </a>
          )}
        </div>
        <p className="text-secondary mb-0">
          {company.description || 'No company description provided yet.'}
        </p>
      </div>

      <h4 className="fw-bold mb-3">Open Positions ({jobs.length})</h4>
      {jobs.length === 0 ? (
        <div className="jp-card p-4 text-muted text-center">
          This company currently has no open positions.
        </div>
      ) : (
        jobs.map((job) => (
          <JobCard key={job.id} job={{ ...job, company }} />
        ))
      )}
    </div>
  );
}
