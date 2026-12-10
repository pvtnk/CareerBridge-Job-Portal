import axiosClient from './axiosClient';

export const authApi = {
  register: (payload) => {
    const endpoint =
      payload.role === 'recruiter'
        ? '/auth/recruiter/register'
        : '/auth/candidate/register';
    return axiosClient.post(endpoint, payload).then((res) => res.data);
  },
  login: (payload) => {
    const endpoint =
      payload.role === 'recruiter'
        ? '/auth/recruiter/login'
        : payload.role === 'candidate'
        ? '/auth/candidate/login'
        : '/auth/login';
    return axiosClient.post(endpoint, payload).then((res) => res.data);
  },
  logout: () => axiosClient.post('/auth/logout').then((res) => res.data),
  getMe: () => axiosClient.get('/auth/me').then((res) => res.data),
};
