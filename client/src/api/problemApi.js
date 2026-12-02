import apiClient from './client';

export const listProblems = (params) =>
  apiClient.get('/problems', { params }).then((r) => r.data);

export const getDueProblems = () =>
  apiClient.get('/problems/due').then((r) => r.data);

export const getProblemById = (id) =>
  apiClient.get(`/problems/${id}`).then((r) => r.data);

export const createProblem = (payload) =>
  apiClient.post('/problems', payload).then((r) => r.data);

export const updateProblem = (id, payload) =>
  apiClient.patch(`/problems/${id}`, payload).then((r) => r.data);

export const deleteProblem = (id) =>
  apiClient.delete(`/problems/${id}`).then((r) => r.data);

export const reviseProblem = (id, outcome) =>
  apiClient.post(`/problems/${id}/revise`, { outcome }).then((r) => r.data);

export const importProblems = (payload) =>
  apiClient.post('/problems/import', payload).then((r) => r.data);
