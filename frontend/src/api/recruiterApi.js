import axiosClient from './axiosClient';

export const recruiterApi = {
  getDashboard: () =>
    axiosClient.get('/recruiter/dashboard').then((res) => res.data),
  getCompany: () =>
    axiosClient.get('/recruiter/company').then((res) => res.data),
  updateCompany: (payload) =>
    axiosClient.put('/recruiter/company', payload).then((res) => res.data),
  getJobs: () => axiosClient.get('/recruiter/jobs').then((res) => res.data),
  getJobApplications: (jobId, status = '') =>
    axiosClient
      .get(`/recruiter/jobs/${jobId}/applications`, {
        params: status ? { status } : {},
      })
      .then((res) => res.data),
};
