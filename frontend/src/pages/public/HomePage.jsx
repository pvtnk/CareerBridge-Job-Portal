import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { jobApi } from '../../api/jobApi';
import { useAuth } from '../../context/AuthContext';
import { EMPLOYMENT_TYPES } from '../../utils/constants';
import JobCard from '../../components/jobs/JobCard';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function HomePage() {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();
  const [keyword, setKeyword] = useState('');
  const [location, setLocation] = useState('');
  const [recentJobs, setRecentJobs] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    jobApi
      .searchJobs({ per_page: 4 })
      .then((data) => setRecentJobs(data.items || []))
      .catch(() => setRecentJobs([]))
      .finally(() => setLoading(false));
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (location.trim()) params.set('location', location.trim());
    navigate(`/jobs?${params.toString()}`);
  };

  return (
    <div className="container py-4">
      <section className="hero-section p-4 p-md-5 mb-5">
        <div className="row align-items-center g-4">
          <div className="col-lg-8">
            <span className="badge bg-white text-primary fw-semibold mb-3 px-3 py-2">
              Your Next Career Move Starts Here
            </span>
            <h1 className="display-5 fw-bold mb-3">
              Find Top Tech &amp; Business Roles or Hire Great Talent
            </h1>
            <p className="lead opacity-75 mb-4">
              Search opportunities by skills, location, salary range, and employment
              type — or build your company profile and manage applicants in one place.
            </p>

            <form
              onSubmit={handleSearch}
              className="bg-white p-2 rounded-3 shadow-sm row g-2 align-items-center"
            >
              <div className="col-md-5">
                <input
                  type="text"
                  className="form-control border-0"
                  placeholder="Job title, skill, or company..."
                  value={keyword}
                  onChange={(e) => setKeyword(e.target.value)}
                />
              </div>
              <div className="col-md-4 border-start">
                <input
                  type="text"
                  className="form-control border-0"
                  placeholder="City or Remote"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                />
              </div>
              <div className="col-md-3 d-grid">
                <button type="submit" className="btn btn-primary fw-semibold">
                  Search Jobs
                </button>
              </div>
            </form>
          </div>

          <div className="col-lg-4 text-lg-end">
            <div className="bg-white bg-opacity-10 border border-white border-opacity-25 rounded-4 p-4 text-start">
              <h5 className="fw-semibold mb-3">Get Started</h5>
              {!isAuthenticated ? (
                <div className="d-grid gap-2">
                  <Link to="/register?role=candidate" className="btn btn-light fw-semibold">
                    I&apos;m a Job Seeker
                  </Link>
                  <Link
                    to="/register?role=recruiter"
                    className="btn btn-outline-light fw-semibold"
                  >
                    I&apos;m a Recruiter / Employer
                  </Link>
                </div>
              ) : (
                <div className="d-grid gap-2">
                  <Link
                    to={
                      user?.role === 'recruiter'
                        ? '/recruiter/dashboard'
                        : '/candidate/dashboard'
                    }
                    className="btn btn-light fw-semibold"
                  >
                    Go to Dashboard
                  </Link>
                  <Link to="/jobs" className="btn btn-outline-light fw-semibold">
                    Browse Open Roles
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      <section className="mb-5">
        <div className="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
          <h4 className="fw-bold mb-0">Explore by Employment Type</h4>
          <Link to="/jobs" className="text-decoration-none fw-medium">
            View all jobs <i className="bi bi-arrow-right" />
          </Link>
        </div>
        <div className="row g-3">
          {EMPLOYMENT_TYPES.map((type) => (
            <div key={type} className="col-6 col-md">
              <Link
                to={`/jobs?employment_type=${encodeURIComponent(type)}`}
                className="jp-card jp-card-hover p-3 text-decoration-none text-dark d-block text-center"
              >
                <div className="fw-semibold">{type}</div>
                <div className="small text-muted">Browse roles</div>
              </Link>
            </div>
          ))}
        </div>
      </section>

      <section>
        <div className="d-flex justify-content-between align-items-center mb-3">
          <h4 className="fw-bold mb-0">Latest Open Positions</h4>
          <Link to="/jobs" className="btn btn-outline-primary btn-sm">
            See All Jobs
          </Link>
        </div>

        {loading ? (
          <LoadingSpinner message="Loading latest jobs..." />
        ) : recentJobs.length === 0 ? (
          <div className="jp-card p-5 text-center text-muted">
            No open jobs posted yet. Recruiters can register and publish the first role!
          </div>
        ) : (
          recentJobs.map((job) => <JobCard key={job.id} job={job} />)
        )}
      </section>
    </div>
  );
}
