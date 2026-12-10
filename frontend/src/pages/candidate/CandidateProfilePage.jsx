import { useEffect, useState } from 'react';
import { applicationApi } from '../../api/applicationApi';
import { candidateApi } from '../../api/candidateApi';
import { useAuth } from '../../context/AuthContext';
import { extractErrorMessage } from '../../utils/formatters';
import AlertMessage from '../../components/common/AlertMessage';
import LoadingSpinner from '../../components/common/LoadingSpinner';

export default function CandidateProfilePage() {
  const { refreshUser } = useAuth();
  const [form, setForm] = useState({
    full_name: '',
    phone: '',
    location: '',
    headline: '',
    skills: '',
    experience_years: 0,
    bio: '',
  });
  const [resumeInfo, setResumeInfo] = useState({
    filename: '',
    url: '',
  });
  const [selectedFile, setSelectedFile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    candidateApi
      .getProfile()
      .then(({ profile }) => {
        setForm({
          full_name: profile.full_name || '',
          phone: profile.phone || '',
          location: profile.location || '',
          headline: profile.headline || '',
          skills: profile.skills || '',
          experience_years: profile.experience_years ?? 0,
          bio: profile.bio || '',
        });
        setResumeInfo({
          filename: profile.resume_filename || '',
          url: profile.resume_url || '',
        });
      })
      .catch((err) => setError(extractErrorMessage(err, 'Failed to load profile.')))
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const res = await candidateApi.updateProfile(form);
      await refreshUser();
      setSuccess(res.message || 'Profile updated.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Failed to update profile.'));
    } finally {
      setSaving(false);
    }
  };

  const handleResumeUpload = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Please choose a PDF, DOC, or DOCX file first.');
      return;
    }
    setError('');
    setSuccess('');
    setUploading(true);
    try {
      const res = await candidateApi.uploadResume(selectedFile);
      setResumeInfo({
        filename: res.profile.resume_filename || '',
        url: res.profile.resume_url || '',
      });
      setSelectedFile(null);
      await refreshUser();
      setSuccess(res.message || 'Resume uploaded successfully.');
    } catch (err) {
      setError(extractErrorMessage(err, 'Resume upload failed.'));
    } finally {
      setUploading(false);
    }
  };

  const handleDownloadResume = async () => {
    if (!resumeInfo.url) return;
    try {
      await applicationApi.downloadResumeFile(
        resumeInfo.url,
        resumeInfo.filename || 'resume.pdf'
      );
    } catch (err) {
      setError(extractErrorMessage(err, 'Unable to download resume.'));
    }
  };

  if (loading) return <LoadingSpinner message="Loading profile..." />;

  return (
    <div className="container py-4">
      <h2 className="fw-bold mb-4">Candidate Profile &amp; Resume</h2>

      <AlertMessage message={error} onClose={() => setError('')} />
      <AlertMessage type="success" message={success} onClose={() => setSuccess('')} />

      <div className="row g-4">
        <div className="col-lg-8">
          <form onSubmit={handleProfileSave} className="jp-card p-4">
            <h5 className="fw-semibold mb-3">Personal &amp; Career Details</h5>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label fw-medium">Full Name *</label>
                <input
                  type="text"
                  name="full_name"
                  className="form-control"
                  value={form.full_name}
                  onChange={handleChange}
                  required
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Phone</label>
                <input
                  type="text"
                  name="phone"
                  className="form-control"
                  placeholder="+1 555-0123"
                  value={form.phone}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Location</label>
                <input
                  type="text"
                  name="location"
                  className="form-control"
                  placeholder="Seattle, WA or Remote"
                  value={form.location}
                  onChange={handleChange}
                />
              </div>
              <div className="col-md-6">
                <label className="form-label fw-medium">Years of Experience</label>
                <input
                  type="number"
                  min="0"
                  name="experience_years"
                  className="form-control"
                  value={form.experience_years}
                  onChange={handleChange}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-medium">Professional Headline</label>
                <input
                  type="text"
                  name="headline"
                  className="form-control"
                  placeholder="e.g. Full Stack Developer specializing in React & Flask"
                  value={form.headline}
                  onChange={handleChange}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-medium">Skills</label>
                <input
                  type="text"
                  name="skills"
                  className="form-control"
                  placeholder="React, Python, Flask, MySQL, Bootstrap"
                  value={form.skills}
                  onChange={handleChange}
                />
              </div>
              <div className="col-12">
                <label className="form-label fw-medium">Summary / Bio</label>
                <textarea
                  rows="4"
                  name="bio"
                  className="form-control"
                  placeholder="Highlight your background, achievements, and career goals..."
                  value={form.bio}
                  onChange={handleChange}
                />
              </div>
            </div>

            <div className="mt-4 d-flex justify-content-end">
              <button type="submit" className="btn btn-primary px-4" disabled={saving}>
                {saving ? 'Saving...' : 'Save Profile'}
              </button>
            </div>
          </form>
        </div>

        <div className="col-lg-4">
          <div className="jp-card p-4">
            <h5 className="fw-semibold mb-3">Resume Upload</h5>
            <p className="small text-muted">
              Accepted formats: <strong>PDF, DOC, DOCX</strong> (Max 5 MB).
            </p>

            {resumeInfo.filename ? (
              <div className="p-3 bg-light rounded border mb-3">
                <div className="small text-muted mb-1">Current Resume</div>
                <div className="fw-medium text-truncate mb-2">
                  <i className="bi bi-file-earmark-text text-primary me-1" />
                  {resumeInfo.filename}
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm w-100"
                  onClick={handleDownloadResume}
                >
                  <i className="bi bi-download me-1" />
                  Download Current Resume
                </button>
              </div>
            ) : (
              <div className="alert alert-warning small">
                Upload your resume so you can apply to jobs with one click.
              </div>
            )}

            <form onSubmit={handleResumeUpload}>
              <div className="mb-3">
                <input
                  type="file"
                  accept=".pdf,.doc,.docx"
                  className="form-control form-control-sm"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary btn-sm w-100"
                disabled={uploading}
              >
                {uploading ? 'Uploading...' : 'Upload / Replace Resume'}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
