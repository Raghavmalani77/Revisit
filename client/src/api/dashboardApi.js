import apiClient from './client';

export const getDashboardStats = () =>
  apiClient.get('/dashboard/stats').then((r) => r.data);

export const getPublicProfile = (username) =>
  apiClient.get(`/public/profile/${encodeURIComponent(username)}`).then((r) => r.data);
