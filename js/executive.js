// Owner: Nishanth

"use strict";

function renderExecutiveOverview() {
  const counts = state.devices.reduce((totals, device) => {
    totals[device.status] = (totals[device.status] || 0) + 1;
    return totals;
  }, {});
  const delivered = counts.provided || 0;
  const ready = counts.ready || 0;
  const pending = counts.pending || 0;
  const preparing = state.devices.filter((device) => ["wiping", "matched", "assigned"].includes(device.status)).length;
  const statuses = [
    ["Pending admin review", pending],
    ["Wipe and preparation", counts.wiping || 0],
    ["Ready for student match", ready],
    ["Matched or delivery assigned", (counts.matched || 0) + (counts.assigned || 0)],
    ["Provided to students", delivered],
  ];
  const rows = statuses.map(([label, count]) => `<tr><td><span class="primary-cell">${label}</span></td><td>${count}</td></tr>`).join("");
  return `<div class="page-heading"><div><p class="heading-kicker">Program reporting</p><h1>Community impact</h1><p class="heading-description">A read-only overview of device distribution and student access.</p></div></div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Total devices</span><span class="metric-icon" aria-hidden="true">▣</span></div><div class="metric-value">${state.devices.length}</div><div class="metric-note">In the community program</div></article>
      <article class="metric-card"><div class="metric-top"><span>Students reached</span><span class="metric-icon gold" aria-hidden="true">♙</span></div><div class="metric-value">${delivered}</div><div class="metric-note">Devices marked as provided</div></article>
      <article class="metric-card"><div class="metric-top"><span>Devices ready</span><span class="metric-icon" aria-hidden="true">✓</span></div><div class="metric-value">${ready}</div><div class="metric-note">Ready for a local student match</div></article>
      <article class="metric-card"><div class="metric-top"><span>Being prepared</span><span class="metric-icon gold" aria-hidden="true">↗</span></div><div class="metric-value">${preparing}</div><div class="metric-note">Progressing through the workflow</div></article>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Distribution pipeline</h2><p class="panel-subtitle">Aggregate program status. Personal student and member details are not shown.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>PROGRAM STAGE</th><th>DEVICES</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
