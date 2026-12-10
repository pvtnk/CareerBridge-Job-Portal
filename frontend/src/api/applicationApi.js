import axiosClient from './axiosClient';

export const applicationApi = {
  applyToJob: (jobId, coverLetter) =>
    axiosClient
      .post(`/jobs/${jobId}/apply`, { cover_letter: coverLetter })
      .then((res) => res.data),
  updateStatus: (applicationId, payload) =>
    axiosClient
      .patch(`/applications/${applicationId}/status`, payload)
      .then((res) => res.data),
  downloadResumeBlob: async (resumePathOrUrl) => {
    const endpoint = resumePathOrUrl.startsWith('/api/')
      ? resumePathOrUrl.replace(/^\/api/, '')
      : `/resumes/${resumePathOrUrl}`;
    const response = await axiosClient.get(endpoint, { responseType: 'blob' });
    return response.data;
  },
  downloadResumeFile: async (resumePathOrUrl, filename = 'resume.pdf') => {
    const blob = await applicationApi.downloadResumeBlob(resumePathOrUrl);
    const blobUrl = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(blobUrl);
  },
};
