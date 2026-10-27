export async function api(path, options = {}) {
  const headers = { ...(options.headers || {}) };
  if (options.body && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const response = await fetch(path, {
    credentials: "include",
    ...options,
    headers,
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const error = new Error(data.error || "No se pudo completar la solicitud");
    error.status = response.status;
    error.details = data.details;
    throw error;
  }
  return data;
}

export function closeSession(id, reason) {
  return api(`/api/sessions/${id}/close`, {
    method: "POST",
    body: JSON.stringify({ reason }),
    keepalive: true,
  }).catch(() => {});
}
