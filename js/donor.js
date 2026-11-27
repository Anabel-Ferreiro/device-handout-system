// Owner: Cole

"use strict";

function renderDonorOverview() {
  const donor = previewDonor();
  const donations = donor ? state.devices.filter((device) => device.donorId === donor.id).sort((a, b) => b.createdAt - a.createdAt) : [];
  const inReview = donations.filter((device) => device.status === "pending").length;
  const inProgress = donations.filter((device) => ["wiping", "ready", "matched", "assigned"].includes(device.status)).length;
  const provided = donations.filter((device) => device.status === "provided").length;
  const rows = donations.length ? donations.map((device) => `<tr>
    <td><span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${escapeHtml(device.condition)} condition</span></span></td>
    <td>${statusBadge(device.status)}</td>
    <td>${device.status === "provided" ? "Device provided" : device.status === "rejected" ? "Contact us if you have questions" : "We’ll update you as your donation progresses."}</td>
  </tr>`).join("") : `<tr><td colspan="3"><div class="empty-state"><strong>No donations on your profile yet</strong>Use the button above to donate a device.</div></td></tr>`;
  return `<div class="page-heading"><div><p class="heading-kicker">Your community contributions</p><h1>${donor ? `Welcome, ${escapeHtml(donor.name)}.` : "Donor overview"}</h1><p class="heading-description">Follow the progress of devices you’ve donated.</p></div><div class="heading-actions"><button class="button button-primary" data-action="new-device"><span aria-hidden="true">＋</span> Donate a device</button></div></div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Your donations</span><span class="metric-icon" aria-hidden="true">▣</span></div><div class="metric-value">${donations.length}</div><div class="metric-note">Devices on your donor profile</div></article>
      <article class="metric-card"><div class="metric-top"><span>In review</span><span class="metric-icon gold" aria-hidden="true">◷</span></div><div class="metric-value">${inReview}</div><div class="metric-note">Waiting for admin review</div></article>
      <article class="metric-card"><div class="metric-top"><span>In progress</span><span class="metric-icon" aria-hidden="true">↗</span></div><div class="metric-value">${inProgress}</div><div class="metric-note">Being prepared or matched</div></article>
      <article class="metric-card"><div class="metric-top"><span>Provided to students</span><span class="metric-icon gold" aria-hidden="true">♡</span></div><div class="metric-value">${provided}</div><div class="metric-note">Your impact in the community</div></article>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Your donated devices</h2><p class="panel-subtitle">Track each device from review to delivery.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>STATUS</th><th>UPDATE</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

function findReturningDonor() {
  openForm(
    "Welcome back",
    "RETURNING DONOR",
    field("contact", "Phone number or email on your profile", "text", { full: true, placeholder: "(503) 555-0142 or you@example.org" }),
    "Find my profile",
    (values) => {
      const contact = String(values.contact).trim().toLocaleLowerCase();
      const donor = state.donors.find((item) =>
        item.phone.toLocaleLowerCase() === contact ||
        item.phone.replace(/\D/g, "") === contact.replace(/\D/g, "") ||
        item.email?.toLocaleLowerCase() === contact
      );
      if (!donor) throw new Error("No donor profile found. Ask an admin to look up or add your existing record.");
      showToast(`Welcome back, ${donor.name}. Your profile is already on file.`);
      window.setTimeout(() => openNewDevice(), 0);
    },
    "Your existing profile will be used. No new account is needed.",
  );
}
