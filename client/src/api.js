// Thin fetch wrapper. A 400 from the API carries { fields }, which the form shows inline.
export class ApiError extends Error {
  constructor(message, { status, fields } = {}) {
    super(message);
    this.status = status;
    this.fields = fields ?? {};
  }
}

async function request(path, options) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers: { 'content-type': 'application/json' }
    });
  } catch {
    throw new ApiError('Cannot reach the server. Check that it is running and try again.');
  }
  const body = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(body.error ?? 'Something went wrong', { status: res.status, fields: body.fields });
  return body;
}

export const api = {
  schemes: () => request('/schemes'),
  samples: () => request('/samples'),
  applications: () => request('/applications'),
  check: (application) => request('/applications/check', { method: 'POST', body: JSON.stringify(application) }),
  submit: (id) => request(`/applications/${id}/submit`, { method: 'POST' })
};
