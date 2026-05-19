export const getAuthHeaders = (token, extra = {}) => {
  const headers = {
    ...(extra || {}),
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

const API_BASE = (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) || '/api';

const resolveUrl = (url) => {
  if (url.startsWith('http://') || url.startsWith('https://')) {
    return url;
  }

  const normalizedBase = API_BASE.endsWith('/') ? API_BASE.slice(0, -1) : API_BASE;

  if (url.startsWith('/')) {
    return `${normalizedBase}${url}`;
  }
  return `${normalizedBase}/${url}`;
};

export const apiRequest = async (url, { token, method = 'GET', body, headers = {}, ...options } = {}) => {
  const finalUrl = resolveUrl(url);
  const finalHeaders = getAuthHeaders(token, headers);

  if (body && !(body instanceof FormData) && !finalHeaders['Content-Type']) {
    finalHeaders['Content-Type'] = 'application/json';
  }

  const response = await fetch(finalUrl, {
    method,
    headers: finalHeaders,
    body: body && !(body instanceof FormData) ? JSON.stringify(body) : body,
    ...options,
  });

  if (!response.ok) {
    const isJson = response.headers.get('content-type')?.includes('application/json');
    const errorPayload = isJson ? await response.json() : await response.text();
    const error = new Error(errorPayload?.detail || 'Request failed');
    error.status = response.status;
    error.payload = errorPayload;
    throw error;
  }

  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type');
  if (contentType?.includes('application/json')) {
    return response.json();
  }

  return response;
};
