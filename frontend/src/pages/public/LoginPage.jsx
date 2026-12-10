import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [roleTab, setRoleTab] = useState('candidate');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user = await login({ email, password, role: roleTab });
      const redirectTo =
        location.state?.from?.pathname ||
        (user.role === 'recruiter'
          ? '/recruiter/dashboard'
          : '/candidate/dashboard');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(extractErrorMessage(err, 'Login failed. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-6 col-lg-5">
          <div className="jp-card p-4 p-md-5">
            <h3 className="fw-bold text-center mb-1">Welcome Back</h3>
            <p className="text-muted text-center small mb-4">
              Sign in as a Job Seeker or Recruiter
            </p>

            <div className="btn-group w-100 mb-4" role="group">
              <button
                type="button"
                className={`btn ${
                  roleTab === 'candidate' ? 'btn-primary' : 'btn-outline-primary'
                }`}
                onClick={() => setRoleTab('candidate')}
              >
                Job Seeker
              </button>
              <button
                type="button"
                className={`btn ${
                  roleTab === 'recruiter' ? 'btn-primary' : 'btn-outline-primary'
                }`}
                onClick={() => setRoleTab('recruiter')}
              >
                Employer / Recruiter
              </button>
            </div>

            <AlertMessage message={error} onClose={() => setError('')} />

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-medium">Email Address</label>
                <input
                  type="email"
                  className="form-control"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              <div className="mb-4">
                <label className="form-label fw-medium">Password</label>
                <input
                  type="password"
                  className="form-control"
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>

              <button
                type="submit"
                className="btn btn-primary w-100 py-2 fw-semibold"
                disabled={submitting}
              >
                {submitting ? 'Signing In...' : 'Log In'}
              </button>
            </form>

            <p className="text-center small text-muted mt-4 mb-0">
              Don&apos;t have an account?{' '}
              <Link to={`/register?role=${roleTab}`} className="fw-semibold">
                Create one
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
