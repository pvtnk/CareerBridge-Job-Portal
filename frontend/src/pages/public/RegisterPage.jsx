import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialRole =
    searchParams.get('role') === 'recruiter' ? 'recruiter' : 'candidate';

  const [role, setRole] = useState(initialRole);
  const [form, setForm] = useState({
    full_name: '',
    email: '',
    password: '',
    company_name: '',
    industry: '',
    location: '',
    skills: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        role,
        full_name: form.full_name,
        email: form.email,
        password: form.password,
        location: form.location,
      };
      if (role === 'recruiter') {
        payload.company_name = form.company_name;
        payload.industry = form.industry;
      } else {
        payload.skills = form.skills;
      }

      const user = await register(payload);
      navigate(
        user.role === 'recruiter'
          ? '/recruiter/dashboard'
          : '/candidate/dashboard',
        { replace: true }
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Registration failed.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container py-5">
      <div className="row justify-content-center">
        <div className="col-md-7 col-lg-6">
          <div className="jp-card p-4 p-md-5">
            <h3 className="fw-bold text-center mb-1">Create Your Account</h3>
            <p className="text-muted text-center small mb-4">
              Choose your role to get started
            </p>

            <div className="btn-group w-100 mb-4" role="group">
              <button
                type="button"
                className={`btn ${
                  role === 'candidate' ? 'btn-primary' : 'btn-outline-primary'
                }`}
                onClick={() => setRole('candidate')}
              >
                Job Seeker
              </button>
              <button
                type="button"
                className={`btn ${
                  role === 'recruiter' ? 'btn-primary' : 'btn-outline-primary'
                }`}
                onClick={() => setRole('recruiter')}
              >
                Employer / Recruiter
              </button>
            </div>

            <AlertMessage message={error} onClose={() => setError('')} />

            <form onSubmit={handleSubmit}>
              <div className="mb-3">
                <label className="form-label fw-medium">Full Name *</label>
                <input
                  type="text"
                  name="full_name"
                  className="form-control"
                  placeholder="Alex Morgan"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-medium">Email Address *</label>
                <input
                  type="email"
                  name="email"
                  className="form-control"
                  placeholder="alex@example.com"
                  value={form.email}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="mb-3">
                <label className="form-label fw-medium">Password *</label>
                <input
                  type="password"
                  name="password"
                  minLength={6}
                  className="form-control"
                  placeholder="Minimum 6 characters"
                  value={form.password}
                  onChange={handleChange}
                  required
                />
              </div>

              {role === 'recruiter' ? (
                <>
                  <div className="mb-3">
                    <label className="form-label fw-medium">Company Name *</label>
                    <input
                      type="text"
                      name="company_name"
                      className="form-control"
                      placeholder="Acme Technologies"
                      value={form.company_name}
                      onChange={handleChange}
                      required
                    />
                  </div>
                  <div className="row g-3 mb-3">
                    <div className="col-sm-6">
                      <label className="form-label fw-medium">Industry</label>
                      <input
                        type="text"
                        name="industry"
                        className="form-control"
                        placeholder="Software / FinTech"
                        value={form.industry}
                        onChange={handleChange}
                      />
                    </div>
                    <div className="col-sm-6">
                      <label className="form-label fw-medium">Location</label>
                      <input
                        type="text"
                        name="location"
                        className="form-control"
                        placeholder="Austin, TX"
                        value={form.location}
                        onChange={handleChange}
                      />
                    </div>
                  </div>
                </>
              ) : (
                <div className="row g-3 mb-3">
                  <div className="col-sm-6">
                    <label className="form-label fw-medium">Location</label>
                    <input
                      type="text"
                      name="location"
                      className="form-control"
                      placeholder="San Francisco, CA or Remote"
                      value={form.location}
                      onChange={handleChange}
                    />
                  </div>
                  <div className="col-sm-6">
                    <label className="form-label fw-medium">Primary Skills</label>
                    <input
                      type="text"
                      name="skills"
                      className="form-control"
                      placeholder="React, Python, SQL"
                      value={form.skills}
                      onChange={handleChange}
                    />
                  </div>
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary w-100 py-2 fw-semibold mt-2"
                disabled={submitting}
              >
                {submitting
                  ? 'Creating Account...'
                  : `Register as ${role === 'recruiter' ? 'Recruiter' : 'Job Seeker'}`}
              </button>
            </form>

            <p className="text-center small text-muted mt-4 mb-0">
              Already registered?{' '}
              <Link to="/login" className="fw-semibold">
                Log in here
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
