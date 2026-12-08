// Central API client — all fetch calls go through here
const BASE = 'http://localhost:5000/api';

function getToken() {
  return localStorage.getItem('urbanpool_token');
}

async function request(method, path, body, isFormData = false) {
  const headers = {};
  const token = getToken();
  if (token) headers['Authorization'] = `Bearer ${token}`;
  if (!isFormData) headers['Content-Type'] = 'application/json';

  const res = await fetch(`${BASE}${path}`, {
    method,
    headers,
    body: isFormData ? body : body ? JSON.stringify(body) : undefined,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `Request failed: ${res.status}`);
  return data;
}

export const api = {
  /* Auth */
  register: (d)  => request('POST', '/auth/register', d),
  login:    (d)  => request('POST', '/auth/login', d),
  getMe:    ()   => request('GET',  '/auth/me'),
  updateProfile: (d) => request('PUT', '/auth/profile', d),

  /* Driver applications */
  applyDriver: (formData) => request('POST', '/driver/apply', formData, true),
  driverStatus: ()        => request('GET',  '/driver/status'),

  /* Rides */
  searchRides:   (q)        => request('GET', `/rides?from=${encodeURIComponent(q.from||'')}&to=${encodeURIComponent(q.to||'')}&date=${q.date||''}`),
  publishRide:   (d)        => request('POST', '/rides', d),
  myPublished:   ()         => request('GET',  '/rides/my-published'),
  myBookings:    ()         => request('GET',  '/rides/my-bookings'),
  bookRide:      (id)       => request('POST', `/rides/${id}/book`),
  respondBooking:(rideId, bookingId, status) =>
                              request('PATCH', `/rides/${rideId}/bookings/${bookingId}`, { status }),
  cancelRide:    (id)       => request('DELETE', `/rides/${id}`),

  /* Admin */
  adminStats:    ()         => request('GET',  '/admin/stats'),
  adminApps:     (status)   => request('GET',  `/admin/applications${status ? `?status=${status}` : ''}`),
  adminReview:   (id, d)    => request('PATCH', `/admin/applications/${id}`, d),
  adminUsers:    ()         => request('GET',  '/admin/users'),
  adminRides:    ()         => request('GET',  '/admin/rides'),

  /* Token helpers */
  saveToken:  (t) => localStorage.setItem('urbanpool_token', t),
  clearToken: ()  => localStorage.removeItem('urbanpool_token'),
  getToken,
};
