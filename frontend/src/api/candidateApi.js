import axiosClient from './axiosClient';

export const candidateApi = {
  getProfile: () =>
    axiosClient.get('/candidate/profile').then((res) => res.data),
  updateProfile: (payload) =>
    axiosClient.put('/candidate/profile', payload).then((res) => res.data),
  uploadResume: (file) => {
    const formData = new FormData();
    formData.append('resume', file);
    return axiosClient
      .post('/candidate/resume', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((res) => res.data);
  },
  getApplications: () =>
    axiosClient.get('/candidate/applications').then((res) => res.data),
};
