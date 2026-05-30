const BASE = '/api';

async function request(path, opts = {}) {
  const res = await fetch(BASE + path, {
    headers: opts.body instanceof FormData ? {} : { 'Content-Type': 'application/json' },
    ...opts
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || `HTTP ${res.status}`);
  }
  if (res.status === 204) return null;
  return res.json();
}

export const api = {
  // Groups
  listGroups:     ()        => request('/groups'),
  getGroup:       (id)      => request(`/groups/${id}`),
  createGroup:    (data)    => request('/groups', { method: 'POST', body: JSON.stringify(data) }),
  deleteGroup:    (id)      => request(`/groups/${id}`, { method: 'DELETE' }),
  reorderMembers: (id, order) => request(`/groups/${id}/reorder`, { method: 'POST', body: JSON.stringify({ order }) }),
  shuffleMembers: (id)      => request(`/groups/${id}/shuffle`, { method: 'POST' }),
  groupSummary:   (id)      => request(`/groups/${id}/summary`),

  // Members
  listMembers:  (groupId)  => request(`/members${groupId ? `?group_id=${groupId}` : ''}`),
  getMember:    (id)       => request(`/members/${id}`),
  createMember: (fd)       => request('/members',    { method: 'POST',  body: fd }),
  updateMember: (id, fd)   => request(`/members/${id}`, { method: 'PATCH', body: fd }),
  deleteMember: (id)       => request(`/members/${id}`, { method: 'DELETE' }),

  // Cycles
  listCycles:   (groupId)  => request(`/cycles${groupId ? `?group_id=${groupId}` : ''}`),
  getCycle:     (id)       => request(`/cycles/${id}`),
  createCycle:  (groupId)  => request('/cycles', { method: 'POST', body: JSON.stringify({ group_id: groupId }) }),
  payoutCycle:  (id)       => request(`/cycles/${id}/payout`, { method: 'POST' }),
  exportCycleUrl: (id)     => `${BASE}/cycles/${id}/export`,

  // Contributions
  listContributions: (params) => {
    const q = new URLSearchParams(params).toString();
    return request(`/contributions${q ? '?' + q : ''}`);
  },
  markPaid:   (id) => request(`/contributions/${id}/mark-paid`,   { method: 'POST' }),
  markUnpaid: (id) => request(`/contributions/${id}/mark-unpaid`, { method: 'POST' }),

  // Payments
  listProviders:    ()                    => request('/payments/providers'),
  initiatePayment:  (contribution_id, provider) =>
    request('/payments/initiate', { method: 'POST', body: JSON.stringify({ contribution_id, provider }) }),
  getPaymentStatus: (id)                  => request(`/payments/${id}/status`),

  // Reminders
  listReminders:   (cycleId) => request(`/reminders${cycleId ? `?cycle_id=${cycleId}` : ''}`),
  sendReminder:    (member_id, cycle_id, message) =>
    request('/reminders/send', { method: 'POST', body: JSON.stringify({ member_id, cycle_id, message }) }),
  processReminders: () => request('/reminders/process', { method: 'POST' })
};
