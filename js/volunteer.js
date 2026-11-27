// Owner: Anabel

"use strict";

function renderVolunteerOverview() {
  const volunteer = previewVolunteer();
  const devices = volunteer ? state.devices.filter((device) => device.volunteerId === volunteer.id) : [];
  const pickedUp = devices.filter((device) => device.status === "picked_up").length;
  const rows = devices.length ? devices.map((device) => {
    const executive = executiveFor(device);
    return `<tr><td><span class="primary-cell">${escapeHtml(deviceLabel(device))}</span></td><td>${statusBadge(device.status)}</td><td>${escapeHtml(executive?.name || "—")}</td></tr>`;
  }).join("") : `<tr><td colspan="3"><div class="empty-state">Device activity linked to your profile will appear here.</div></td></tr>`;
  return `<div class="page-heading"><div><p class="heading-kicker">Volunteer profile</p><h1>${volunteer ? `Welcome, ${escapeHtml(volunteer.name)}.` : "Volunteer overview"}</h1><p class="heading-description">Review device records associated with your profile.</p></div><div class="heading-actions"><button class="button button-primary" data-page-link="devices">View my devices <span aria-hidden="true">→</span></button></div></div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Associated devices</span><span class="metric-icon gold" aria-hidden="true">▣</span></div><div class="metric-value">${devices.length}</div><div class="metric-note">Device records linked to your profile</div></article>
      <article class="metric-card"><div class="metric-top"><span>Picked up</span><span class="metric-icon" aria-hidden="true">✓</span></div><div class="metric-value">${pickedUp}</div><div class="metric-note">Recorded pickups for these devices</div></article>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Device activity</h2><p class="panel-subtitle">Current status and pickup executive.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>STATUS</th><th>PICKUP EXECUTIVE</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
