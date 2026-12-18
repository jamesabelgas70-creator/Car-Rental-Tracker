// The one place the browser talks to the server. Used by the models only (never by views).

// An error from the server: message for a banner, status (401, 409...) and field errors for a form
export class ApiError extends Error {
  constructor(message, status, errors = null) {
    super(message);
    this.status = status;
    this.errors = errors;
  }
}

// api('/cars') -> the parsed JSON. api('/cars', { method: 'POST', body: car }) sends JSON.
// Throws ApiError when the server cannot be reached or answers with an error status.
export const api = async function (path, { method = 'GET', body } = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that it is running, then reload the page.', 0);
  }

  const data = res.status === 204 ? null : await res.json().catch(() => null);
  if (!res.ok) {
    const message = data?.error ?? (data?.errors ? 'Please fix the highlighted fields.' : 'Something went wrong. Please try again.');
    throw new ApiError(message, res.status, data?.errors ?? null);
  }
  return data;
};
