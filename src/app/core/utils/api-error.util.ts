import { API_BASE_URL } from '../constants/api-endpoints';

/**
 * Extracts a human-readable error message from dotnet-starter-kit API responses.
 */
export function extractApiErrorMessage(err: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const e = err as {
    status?: number;
    message?: string;
    error?: {
      messages?: string[];
      exception?: string;
      title?: string;
      detail?: string;
      message?: string;
      errors?: Record<string, string[]>;
    } | string;
  };

  if (e?.status === 0) {
    return `Cannot connect to the backend API (${API_BASE_URL}). Make sure the server is running and accessible.`;
  }

  if (typeof e?.error === 'string' && e.error.trim()) {
    return e.error.trim();
  }

  if (e?.error && typeof e.error === 'object') {
    if (Array.isArray(e.error.messages) && e.error.messages.length > 0) {
      return e.error.messages[0];
    }
    if (e.error.errors && typeof e.error.errors === 'object') {
      const firstKey = Object.keys(e.error.errors)[0];
      if (firstKey && Array.isArray(e.error.errors[firstKey]) && e.error.errors[firstKey].length > 0) {
        return e.error.errors[firstKey][0];
      }
    }
    if (e.error.exception) return e.error.exception;
    if (e.error.detail) return e.error.detail;
    if (e.error.title) return e.error.title;
    if (e.error.message) return e.error.message;
  }

  if (e?.status === 401) {
    return 'Invalid email or password, or your session has expired.';
  }
  if (e?.status === 403) {
    return 'You do not have permission to perform this action.';
  }

  return e?.message || fallback;
}

