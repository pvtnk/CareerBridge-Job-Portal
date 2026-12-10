import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { jobApi } from '../../api/jobApi';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';
import Pagination from '../../components/common/Pagination';
import JobCard from '../../components/jobs/JobCard';
import JobFilterSidebar from '../../components/jobs/JobFilterSidebar';

const EMPTY_FILTERS = {
  q: '',
  skills: '',
  location: '',
  employment_type: '',
  salary_min: '',
  salary_max: '',
  sort: 'newest',
};

function readFiltersFromParams(searchParams) {
  return {
    q: searchParams.get('q') || '',
    skills: searchParams.get('skills') || '',
    location: searchParams.get('location') || '',
    employment_type: searchParams.get('employment_type') || '',
    salary_min: searchParams.get('salary_min') || '',
    salary_max: searchParams.get('salary_max') || '',
    sort: searchParams.get('sort') || 'newest',
  };
}

export default function JobsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [filters, setFilters] = useState(() => readFiltersFromParams(searchParams));
  const [jobsData, setJobsData] = useState({
    items: [],
    total: 0,
    page: 1,
    total_pages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchJobs = useCallback(async (activeFilters, targetPage) => {
    setLoading(true);
    setError('');
    try {
      const cleanParams = { page: targetPage, per_page: 10 };
      Object.entries(activeFilters).forEach(([key, val]) => {
        if (val !== '' && val !== null && val !== undefined) {
          cleanParams[key] = val;
        }
      });
      const data = await jobApi.searchJobs(cleanParams);
      setJobsData(data);
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to load jobs.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const activeFilters = readFiltersFromParams(searchParams);
    const activePage = Number(searchParams.get('page')) || 1;
    setFilters(activeFilters);
    fetchJobs(activeFilters, activePage);
  }, [fetchJobs, searchParams]);

  const syncUrlAndSearch = (nextFilters, nextPage = 1) => {
    const nextParams = new URLSearchParams();
    Object.entries(nextFilters).forEach(([k, v]) => {
      if (v) nextParams.set(k, v);
    });
    if (nextPage > 1) nextParams.set('page', String(nextPage));
    setSearchParams(nextParams);
  };

  const handleKeywordSubmit = (e) => {
    e.preventDefault();
    syncUrlAndSearch(filters, 1);
  };

  const handleReset = () => {
    setFilters(EMPTY_FILTERS);
    syncUrlAndSearch(EMPTY_FILTERS, 1);
  };

  return (
    <div className="container py-4">
      <div className="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 gap-3">
        <div>
          <h2 className="fw-bold mb-1">Browse Open Jobs</h2>
          <p className="text-muted mb-0">
            {jobsData.total} {jobsData.total === 1 ? 'position' : 'positions'} found
          </p>
        </div>

        <form onSubmit={handleKeywordSubmit} className="d-flex gap-2" style={{ maxWidth: '420px', width: '100%' }}>
          <input
            type="text"
            className="form-control"
            placeholder="Search job title, keyword, or company..."
            value={filters.q}
            onChange={(e) => setFilters((prev) => ({ ...prev, q: e.target.value }))}
          />
          <button type="submit" className="btn btn-primary px-3">
            Search
          </button>
        </form>
      </div>

      <AlertMessage message={error} onClose={() => setError('')} />

      <div className="row g-4">
        <div className="col-lg-3">
          <JobFilterSidebar
            filters={filters}
            onChange={setFilters}
            onApply={() => syncUrlAndSearch(filters, 1)}
            onReset={handleReset}
          />
        </div>

        <div className="col-lg-9">
          {loading ? (
            <LoadingSpinner message="Searching jobs..." />
          ) : jobsData.items.length === 0 ? (
            <div className="jp-card p-5 text-center">
              <h5 className="fw-semibold">No matching jobs found</h5>
              <p className="text-muted mb-3">
                Try adjusting your skills, location, or salary filters.
              </p>
              <button type="button" className="btn btn-outline-primary btn-sm" onClick={handleReset}>
                Clear Filters
              </button>
            </div>
          ) : (
            <>
              {jobsData.items.map((job) => (
                <JobCard key={job.id} job={job} />
              ))}
              <Pagination
                page={jobsData.page}
                totalPages={jobsData.total_pages}
                onPageChange={(nextPage) => syncUrlAndSearch(filters, nextPage)}
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
