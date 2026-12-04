// Owner: Nishanth

"use strict";

function renderExecutiveOverview() {
  const previewExec = previewExecutive();
  const pickups = state.devices.filter((device) =>
    ["pickup_assigned", "picked_up"].includes(device.status) && device.executiveId === previewExec?.id
  );
  const assigned = pickups.filter((device) => device.status === "pickup_assigned");
  const pickedUp = pickups.filter((device) => device.status === "picked_up");
  const nextPickup = assigned[0];
  const donor = nextPickup ? donorFor(nextPickup) : null;
  const executive = nextPickup ? executiveFor(nextPickup) : null;
  return `<div class="page-heading"><div><p class="heading-kicker">Pickup Executive</p><h1>Pickup queue</h1><p class="heading-description">Review assigned pickups and confirm when a device is collected.</p></div></div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Pickups to complete</span><span class="metric-icon gold" aria-hidden="true">⌖</span></div><div class="metric-value">${assigned.length}</div><div class="metric-note">Assigned to pickup executives</div></article>
      <article class="metric-card"><div class="metric-top"><span>Pickups completed</span><span class="metric-icon" aria-hidden="true">✓</span></div><div class="metric-value">${pickedUp.length}</div><div class="metric-note">Devices collected</div></article>
    </div>
    ${nextPickup ? `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">Next pickup</h2><p class="panel-subtitle">${escapeHtml(deviceLabel(nextPickup))} · ${escapeHtml(nextPickup.condition)} condition</p></div>${statusBadge(nextPickup.status)}</div><div class="delivery-details"><div><span class="delivery-label">PICK UP FROM</span><strong>${escapeHtml(donor?.name || "Donor not found")}</strong><span>${escapeHtml(donor?.address || "Address unavailable")}</span></div><div><span class="delivery-label">CONTACT</span><strong>${escapeHtml(donor?.phone || "Phone unavailable")}</strong><span>${escapeHtml(executive?.name || "Pickup executive not assigned")}${executive?.locality ? ` · ${escapeHtml(executive.locality)}` : ""}</span></div></div><div class="dialog-actions"><button class="button button-primary button-small" data-action="mark-picked-up" data-id="${nextPickup.id}">Confirm pickup</button></div></section>`
      : `<section class="panel"><div class="empty-state"><strong>No active pickups</strong>New assignments will appear here after an admin approves a device and assigns it to a pickup executive.</div></section>`}`;
}

function renderExecutiveDevices(allDevices) {
  const previewExec = previewExecutive();
  const pickups = allDevices.filter((device) =>
    ["pickup_assigned", "picked_up"].includes(device.status) && device.executiveId === previewExec?.id
  );
  const rows = pickups.length ? pickups.map((device) => {
    const donor = donorFor(device);
    const executive = executiveFor(device);
    const action = device.status === "pickup_assigned"
      ? `<button class="button button-primary button-small" data-action="mark-picked-up" data-id="${device.id}">Confirm pickup</button>`
      : statusBadge(device.status);
    return `<tr>
      <td><span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${escapeHtml(device.condition)} condition</span></span></td>
      <td><span class="primary-cell">${escapeHtml(donor?.name || "Donor not found")}<span class="secondary-cell">${escapeHtml(donor?.address || "Address unavailable")}</span></span></td>
      <td><span class="primary-cell">${escapeHtml(executive?.name || "Pickup executive not assigned")}<span class="secondary-cell">${escapeHtml(executive?.locality || "")}</span></span></td>
      <td>${statusBadge(device.status)}</td>
      <td><div class="table-action">${action}</div></td>
    </tr>`;
  }).join("") : `<tr><td colspan="5"><div class="empty-state"><strong>No pickups assigned</strong>Ask an admin to assign a nearby approved device to your profile.</div></td></tr>`;
  return `<div class="page-heading"><div><p class="heading-kicker">Pickup Executive</p><h1>Pickup assignments</h1><p class="heading-description">View assigned and completed device pickups.</p></div></div>
    ${roleNotice()}
    <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>PICK UP FROM</th><th>PICKUP EXECUTIVE</th><th>STATUS</th><th>NEXT STEP</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
