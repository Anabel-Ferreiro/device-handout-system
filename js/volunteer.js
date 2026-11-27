// Owner: Anabel

"use strict";

function renderVolunteerOverview() {
  const volunteer = previewVolunteer();
  const deliveries = volunteer ? state.devices.filter((device) => device.volunteerId === volunteer.id) : [];
  const assigned = deliveries.filter((device) => device.status === "assigned");
  const delivered = deliveries.filter((device) => device.status === "provided");
  const nextDelivery = assigned[0];
  const student = nextDelivery ? studentFor(nextDelivery) : null;
  return `<div class="page-heading"><div><p class="heading-kicker">Your community deliveries</p><h1>${volunteer ? `Welcome, ${escapeHtml(volunteer.name)}.` : "Volunteer overview"}</h1><p class="heading-description">See what’s on your route and the impact you’ve made.</p></div><div class="heading-actions"><button class="button button-primary" data-page-link="devices">View my deliveries <span aria-hidden="true">→</span></button></div></div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Deliveries to make</span><span class="metric-icon gold" aria-hidden="true">⌖</span></div><div class="metric-value">${assigned.length}</div><div class="metric-note">Assigned to your volunteer profile</div></article>
      <article class="metric-card"><div class="metric-top"><span>Students reached</span><span class="metric-icon" aria-hidden="true">♙</span></div><div class="metric-value">${delivered.length}</div><div class="metric-note">Your completed device handoffs</div></article>
    </div>
    ${nextDelivery ? `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">Up next</h2><p class="panel-subtitle">Your assigned device and student handoff.</p></div>${statusBadge(nextDelivery.status)}</div><div class="delivery-details"><div><span class="delivery-label">DEVICE</span><strong>${escapeHtml(deviceLabel(nextDelivery))}</strong><span>${escapeHtml(nextDelivery.condition)} condition</span></div><div><span class="delivery-label">DELIVER TO</span><strong>${escapeHtml(student?.name || "Student not found")}</strong><span>${escapeHtml(student?.address || "Address unavailable")}</span></div></div></section>`
      : `<section class="panel"><div class="empty-state"><strong>No active deliveries</strong>When an admin assigns a device to you, the student and delivery details will appear here.</div></section>`}`;
}
