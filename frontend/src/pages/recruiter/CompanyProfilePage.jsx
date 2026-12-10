import { useEffect, useState } from 'react';
import { recruiterApi } from '../../api/recruiterApi';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function CompanyProfilePage() {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    company_name: '',
    industry: '',
    location: '',
    website: '',
    company_size: '',
    description: '',
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    recruiterApi
      .getCompany()
      .then(({ company }) => {
        setForm({
          company_name: company.company_name || '',
          industry: company.industry || '',
          location: company.location || '',
          website: company.website || '',
          company_size: company.company_size || '',
          description: company.description || '',
        });
      })
      .catch((err) => {
        if (err?.response?.status !== 404) {
          setError(extractErrorMessage(err, 'Failed to load company profile.'));
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await recruiterApi.updateCompany(form);
      await refreshUser();
      setSuccess(res.message || 'Company profile updated successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to save company profile.'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading company profile..." />;

  return (
    <div className="container py-4">
      <div className="row justify-content-center">
        <div className="col-lg-8">
          <h2 className="fw-bold mb-1">Company Profile</h2>
          <p className="text-muted mb-4">
            This information is shown to job seekers on all of your job postings.
          </p>

          <AlertMessage message={error} onClose={() => setError('')} />
          <AlertMessage
            type="success"
            message={success}
            onClose={() => setSuccess('')}
          />

          <form onSubmit={handleSubmit} className="jp-card p-4">
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-medium">Company Name *</label>
                <input
                  type="text"
                  name="company_name"
                  className="form-control"
                  value={form.company_name}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-medium">Industry</label>
                <input
                  type="text"
                  name="industry"
                  className="form-control"
                  placeholder="e.g. Software, Healthcare, FinTech"
                  value={form.industry}
                  onChange={handleChange}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-medium">Headquarters / Location</label>
                <input
                  type="text"
                  name="location"
                  className="form-control"
                  placeholder="e.g. Austin, TX"
                  value={form.location}
                  onChange={handleChange}
                />
              </div>

              <div className="col-md-6">
                <label className="form-label fw-medium">Company Size</label>
                <select
                  name="company_size"
                  className="form-select"
                  value={form.company_size}
                  onChange={handleChange}
                >
                  <option value="">Select size</option>
                  <option value="1-10 employees">1-10 employees</option>
                  <option value="11-50 employees">11-50 employees</option>
                  <option value="51-200 employees">51-200 employees</option>
                  <option value="201-500 employees">201-500 employees</option>
                  <option value="500+ employees">500+ employees</option>
                </select>
              </div>

              <div className="col-12">
                <label className="form-label fw-medium">Website URL</label>
                <input
                  type="url"
                  name="website"
                  className="form-control"
                  placeholder="https://example.com"
                  value={form.website}
                  onChange={handleChange}
                />
              </div>

              <div className="col-12">
                <label className="form-label fw-medium">About the Company</label>
                <textarea
                  rows="5"
                  name="description"
                  className="form-control"
                  placeholder="Share your company mission, culture, and products..."
                  value={form.description}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="mt-4 d-flex justify-content-end">
              <button type="submit" className="btn btn-primary px-4" disabled={saving}>
                {saving ? 'Saving...' : 'Save Company Profile'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
