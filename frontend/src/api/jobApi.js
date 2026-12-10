import axiosClient from './axiosClient';

export const jobApi = {
  searchJobs: (params) =>
    axiosClient.get('/jobs', { params }).then((res) => res.data),
  getJobById: (jobId) =>
    axiosClient.get(`/jobs/${jobId}`).then((res) => res.data),
  createJob: (payload) =>
    axiosClient.post('/jobs', payload).then((res) => res.data),
  updateJob: (jobId, payload) =>
    axiosClient.put(`/jobs/${jobId}`, payload).then((res) => res.data),
  deleteJob: (jobId) =>
    axiosClient.delete(`/jobs/${jobId}`).then((res) => res.data),
  getCompanyProfile: (companyId) =>
    axiosClient.get(`/companies/${companyId}`).then((res) => res.data),
};
