import axios from 'axios';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api/v1',
  // Required so the browser sends and saves httpOnly JWT cookies across origins
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Extract a human-readable message (plus optional field errors) from an Axios error.
 */
export function getApiError(err) {
  const data = err?.response?.data;
  if (data?.errors && data.errors.length > 0) {
    return `${data.message}: ${data.errors.map((e) => e.message).join(', ')}`;
  }
  return data?.message || err?.message || 'Something went wrong';
}

export default apiClient;
