"use strict";

const STORAGE_KEY = "kindred-community-prototype-v1";
const ROLES = {
  admin: { label: "Admin", initial: "A" },
  donor: { label: "Donor", initial: "D" },
  executive: { label: "Executive", initial: "E" },
  volunteer: { label: "Volunteer", initial: "V" },
  student: { label: "Student", initial: "S" },
};
const PAGE_NAMES = {
  overview: "Overview",
  devices: "Devices",
  students: "Students",
  volunteers: "Volunteers",
  donors: "Donors",
};
const ROLE_PAGES = {
  admin: ["overview", "devices", "students", "volunteers", "donors"],
  donor: ["overview", "devices", "donors"],
  executive: ["overview", "devices"],
  volunteer: ["overview", "devices", "volunteers"],
  student: ["overview", "devices", "students"],
};
const ROLE_HOME = {
  admin: "overview",
  donor: "overview",
  executive: "overview",
  volunteer: "overview",
  student: "overview",
};

function createInitialState() {
  const now = Date.now();
  return {
    nextId: 20,
    donors: [
      { id: 1, name: "Olivia Chen", address: "18 Willow Lane, Portland, OR 97205", phone: "(503) 555-0142", email: "olivia@example.org" },
      { id: 2, name: "Marcus Rivera", address: "240 Pine Street, Portland, OR 97205", phone: "(503) 555-0186", email: "marcus@example.org" },
      { id: 3, name: "Aisha Patel", address: "91 Oak Avenue, Portland, OR 97204", phone: "(503) 555-0131", email: "aisha@example.org" },
    ],
    volunteers: [
      { id: 4, name: "Sam Taylor", address: "12 Cedar Road, Portland, OR 97205", phone: "(503) 555-0119", email: "sam@example.org" },
      { id: 5, name: "Jamie Brooks", address: "620 Alder Street, Portland, OR 97204", phone: "(503) 555-0194", email: "jamie@example.org" },
    ],
    registrations: [],
    students: [
      { id: 6, name: "Maya Johnson", studentId: "ST-20418", address: "44 North Street, Portland, OR 97205", verified: true, deviceId: 10, createdAt: now - 86400000 },
      { id: 7, name: "Ethan Williams", studentId: "ST-20423", address: "310 Park Avenue, Portland, OR 97205", verified: true, deviceId: 14, createdAt: now - 3600000 },
      { id: 8, name: "Sofia Garcia", studentId: "ST-20431", address: "81 Market Street, Portland, OR 97204", verified: false, deviceId: null, createdAt: now - 900000 },
      { id: 9, name: "Noah Davis", studentId: "ST-20438", address: "75 Birch Street, Portland, OR 97205", verified: true, deviceId: null, createdAt: now - 600000 },
    ],
    devices: [
      { id: 10, donorId: 1, make: "Apple", model: "MacBook Air", condition: "Good", value: 450, status: "provided", studentId: 6, volunteerId: 4, createdAt: now - 86400000 * 8 },
      { id: 11, donorId: 1, make: "Dell", model: "Latitude 5420", condition: "Good", value: 320, status: "ready", studentId: null, volunteerId: null, createdAt: now - 3600000 * 30 },
      { id: 12, donorId: 2, make: "Lenovo", model: "ThinkPad T14", condition: "Very good", value: 390, status: "pending", studentId: null, volunteerId: null, createdAt: now - 3600000 * 5 },
      { id: 13, donorId: 3, make: "HP", model: "ProBook 450", condition: "Fair", value: 180, status: "wiping", studentId: null, volunteerId: null, createdAt: now - 86400000 },
      { id: 14, donorId: 2, make: "Microsoft", model: "Surface Laptop 4", condition: "Good", value: 280, status: "assigned", studentId: 7, volunteerId: 4, createdAt: now - 3600000 * 12 },
    ],
    events: [
      { text: "Sam Taylor delivered a MacBook Air to Maya Johnson.", time: now - 86400000 },
      { text: "Dell Latitude 5420 was wiped and marked ready.", time: now - 3600000 * 30 },
      { text: "A ThinkPad T14 was submitted by Marcus Rivera.", time: now - 3600000 * 5 },
    ],
    role: "admin",
  };
}

function loadState() {
  const saved = localStorage.getItem(STORAGE_KEY);
  if (!saved) return createInitialState();
  try {
    const parsed = JSON.parse(saved);
    if (
      parsed &&
      Array.isArray(parsed.donors) &&
      Array.isArray(parsed.volunteers) &&
      Array.isArray(parsed.students) &&
      Array.isArray(parsed.devices) &&
      Array.isArray(parsed.events)
    ) {
      return { ...createInitialState(), ...parsed, registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [] };
    }
  } catch (error) {
    console.error("Could not read the saved Kindred prototype records.", error);
    showToast("Saved records could not be read. Reset this prototype's browser data to continue.", true);
    throw error;
  }
  throw new Error("Saved Kindred prototype records have an invalid format.");
}

let state;
try {
  state = loadState();
} catch {
  state = createInitialState();
}
let currentPage = "overview";
let searchTerm = "";
let toastTimer;

const pageContent = document.getElementById("page-content");
const formDialog = document.getElementById("form-dialog");
const recordForm = document.getElementById("record-form");

function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (error) {
    console.error("Could not save the Kindred prototype records.", error);
    showToast("Changes could not be saved in this browser. Check browser storage settings.", true);
    throw error;
  }
}

function showToast(message, isError = false) {
  const region = document.getElementById("toast-region");
  const toast = document.createElement("div");
  toast.className = `toast${isError ? " error" : ""}`;
  toast.textContent = message;
  region.append(toast);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.remove(), 3600);
}

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character]);
}

function addressZip(address) {
  const match = String(address).match(/\b\d{5}(?:-\d{4})?\b/);
  return match ? match[0].slice(0, 5) : "";
}

function donorFor(device) {
  return state.donors.find((donor) => donor.id === device.donorId);
}

function studentFor(device) {
  return state.students.find((student) => student.id === device.studentId);
}

function volunteerFor(device) {
  return state.volunteers.find((volunteer) => volunteer.id === device.volunteerId);
}

function previewStudent() {
  return state.students.find((student) => student.id === 6);
}

function previewDonor() {
  return state.donors.find((donor) => donor.id === 1);
}

function previewVolunteer() {
  return state.volunteers.find((volunteer) => volunteer.id === 4);
}

function availableStudents(device) {
  const donor = donorFor(device);
  if (!donor) return [];
  const zip = addressZip(donor.address);
  return state.students.filter((student) =>
    student.verified &&
    !student.deviceId &&
    addressZip(student.address) &&
    addressZip(student.address) === zip
  );
}

function availableVolunteers(device) {
  const donor = donorFor(device);
  if (!donor) return [];
  const zip = addressZip(donor.address);
  return state.volunteers.filter((volunteer) =>
    !state.devices.some((assigned) => assigned.volunteerId === volunteer.id && assigned.status === "assigned") &&
    addressZip(volunteer.address) &&
    addressZip(volunteer.address) === zip
  );
}

function statusLabel(status) {
  return ({
    pending: "Pending review",
    rejected: "Rejected",
    wiping: "Needs wiping",
    ready: "Ready",
    matched: "Student matched",
    assigned: "Delivery assigned",
    provided: "Provided",
  })[status] || status;
}

function statusBadge(status) {
  return `<span class="badge badge-${escapeHtml(status)}">${escapeHtml(statusLabel(status))}</span>`;
}

function relativeTime(timestamp) {
  const minutes = Math.max(1, Math.floor((Date.now() - timestamp) / 60000));
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

function deviceLabel(device) {
  return `${device.make} ${device.model}`;
}

function roleNotice() {
  if (state.role === "admin") return "";
  const messages = {
    donor: "Donor access: submit donated devices and review your existing donor profile. Only an admin can approve or reject a device.",
    executive: "Executive access: review program activity and community outcomes. Records and approval decisions are read-only.",
    volunteer: "Volunteer preview profile: Sam Taylor. View local device handoffs and mark your assigned deliveries as provided. Only an admin can approve or reject a device.",
    student: "Student preview profile: Maya Johnson. You can view your own student record and assigned device only.",
  };
  return `<div class="access-banner"><span aria-hidden="true">⌑</span><span>${messages[state.role]}</span></div>`;
}

function renderOverview() {
  if (state.role === "student") return renderStudentOverview();
  if (state.role === "donor") return renderDonorOverview();
  if (state.role === "volunteer") return renderVolunteerOverview();
  if (state.role === "executive") return renderExecutiveOverview();
  const pending = state.devices.filter((device) => device.status === "pending").length;
  const ready = state.devices.filter((device) => device.status === "ready").length;
  const delivered = state.devices.filter((device) => device.status === "provided").length;
  const inProgress = state.devices.filter((device) => ["wiping", "matched", "assigned"].includes(device.status)).length;
  const reviewQueue = [...state.devices].filter((device) => device.status === "pending").slice(0, 4);
  const recentEvents = [...state.events].sort((a, b) => b.time - a.time).slice(0, 5);
  const reviewRows = reviewQueue.length
    ? reviewQueue.map((device) => {
      const donor = donorFor(device);
      return `<tr>
        <td><span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${escapeHtml(device.condition)} condition</span></span></td>
        <td>${escapeHtml(donor?.name || "Unknown donor")}<span class="secondary-cell">${escapeHtml(donor ? addressZip(donor.address) : "")} area</span></td>
        <td>${statusBadge(device.status)}</td>
        <td>${state.role === "admin" ? `<button class="button-link" data-page-link="devices">Review →</button>` : "—"}</td>
      </tr>`;
    }).join("")
    : `<tr><td colspan="4"><div class="empty-state">No devices waiting for review.</div></td></tr>`;
  const activity = recentEvents.length
    ? recentEvents.map((event) => `<div class="activity-item"><span class="activity-marker" aria-hidden="true">✳</span><div class="activity-copy"><p>${escapeHtml(event.text)}</p><div class="activity-time">${relativeTime(event.time)}</div></div></div>`).join("")
    : `<div class="empty-state">Activity will appear here as your community gets involved.</div>`;
  return `
    <div class="page-heading">
      <div><p class="heading-kicker">Wednesday, October 21</p><h1>Good things are growing.</h1><p class="heading-description">Here’s what’s happening in your community today.</p></div>
      <div class="heading-actions">
        ${state.role === "admin" || state.role === "donor" ? `<button class="button button-primary" data-action="new-device"><span aria-hidden="true">＋</span> Donate a device</button>` : ""}
        ${state.role === "admin" ? `<button class="button button-secondary" data-action="new-student"><span aria-hidden="true">＋</span> Add a student</button>` : ""}
      </div>
    </div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Devices in review</span><span class="metric-icon gold" aria-hidden="true">◷</span></div><div class="metric-value">${pending}</div><div class="metric-note">${pending ? "Awaiting admin decision" : "All submissions reviewed"}</div></article>
      <article class="metric-card"><div class="metric-top"><span>Ready for students</span><span class="metric-icon" aria-hidden="true">▣</span></div><div class="metric-value">${ready}</div><div class="metric-note">${inProgress} more in the preparation process</div></article>
      <article class="metric-card"><div class="metric-top"><span>Students connected</span><span class="metric-icon" aria-hidden="true">♙</span></div><div class="metric-value">${delivered}</div><div class="metric-note">${state.students.filter((student) => student.verified).length} verified student profiles</div></article>
      <article class="metric-card"><div class="metric-top"><span>Community members</span><span class="metric-icon gold" aria-hidden="true">♡</span></div><div class="metric-value">${state.donors.length + state.volunteers.length}</div><div class="metric-note">${state.donors.length} donors · ${state.volunteers.length} volunteers</div></article>
    </div>
    <div class="dashboard-grid">
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Needs your attention</h2><p class="panel-subtitle">New donations waiting for an admin review</p></div><button class="button-link" data-page-link="devices">View all →</button></div>
        <div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>DONOR / AREA</th><th>STATUS</th><th></th></tr></thead><tbody>${reviewRows}</tbody></table></div>
      </section>
      <section class="panel">
        <div class="panel-header"><div><h2 class="panel-title">Community activity</h2><p class="panel-subtitle">Little moments making a big difference</p></div></div>
        <div class="activity-list">${activity}</div>
      </section>
    </div>
    ${state.role === "admin" ? renderRegistrationQueue() : ""}
    <section class="panel section-spacer">
      <div class="panel-header"><div><h2 class="panel-title">The journey to a student’s hands</h2><p class="panel-subtitle">Every donated device follows a clear, accountable path</p></div><button class="button-link" data-page-link="devices">Manage devices →</button></div>
      <div class="workflow-strip">
        <div class="workflow-step ${pending ? "is-current" : "is-done"}"><span class="step-number">1</span><span>Admin review</span></div>
        <div class="workflow-step ${inProgress && !ready ? "is-current" : ready || delivered ? "is-done" : ""}"><span class="step-number">2</span><span>Secure wipe</span></div>
        <div class="workflow-step ${ready ? "is-current" : delivered ? "is-done" : ""}"><span class="step-number">3</span><span>Local student match</span></div>
        <div class="workflow-step ${delivered ? "is-done" : ""}"><span class="step-number">4</span><span>Volunteer delivery</span></div>
      </div>
    </section>`;
}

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

function renderStudentOverview() {
  const student = previewStudent();
  const device = student?.deviceId ? state.devices.find((item) => item.id === student.deviceId) : null;
  return `<div class="page-heading"><div><p class="heading-kicker">Your learning access</p><h1>Welcome${student ? `, ${escapeHtml(student.name)}` : ""}.</h1><p class="heading-description">Check your student verification and device status.</p></div></div>
    ${roleNotice()}
    ${student ? `<div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Student profile</span><span class="metric-icon" aria-hidden="true">♙</span></div><div class="metric-value">${escapeHtml(student.studentId)}</div><div class="metric-note">${student.verified ? "Student ID verified" : "Verification pending"}</div></article>
      <article class="metric-card"><div class="metric-top"><span>Your device</span><span class="metric-icon gold" aria-hidden="true">▣</span></div><div class="metric-value">${device ? escapeHtml(device.model) : "Not matched"}</div><div class="metric-note">${device ? escapeHtml(statusLabel(device.status)) : "A device will appear when one is matched to you"}</div></article>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Your student record</h2><p class="panel-subtitle">Only your own profile is shown in this student preview.</p></div>${statusBadge(student.verified ? "verified" : "unverified")}</div><div class="delivery-details student-profile-details"><div><span class="delivery-label">STUDENT</span><strong>${escapeHtml(student.name)}</strong><span>${escapeHtml(student.studentId)}</span></div><div><span class="delivery-label">YOUR DEVICE</span><strong>${device ? escapeHtml(deviceLabel(device)) : "No device assigned yet"}</strong><span>${device ? escapeHtml(statusLabel(device.status)) : "You'll see it here when matched"}</span></div></div></section>`
      : `<section class="panel"><div class="empty-state"><strong>Student preview profile unavailable</strong>Ask an admin to set up a student profile for this demo.</div></section>`}`;
}

function renderRegistrationQueue() {
  const pending = [...state.registrations].filter((registration) => registration.status === "pending");
  const rows = pending.length ? pending.map((registration) => `
    <div class="activity-item">
      <span class="activity-marker" aria-hidden="true">${registration.role === "student" ? "♙" : registration.role === "donor" ? "♡" : "♧"}</span>
      <div class="activity-copy">
        <p><strong>${escapeHtml(registration.name)}</strong> registered as a ${escapeHtml(registration.role)}${registration.role === "student" ? ` · student ID ${escapeHtml(registration.studentId)}` : ""}</p>
        <div class="activity-time">${escapeHtml(registration.phone)} · ${escapeHtml(registration.email)} · ${escapeHtml(addressZip(registration.address) || "ZIP missing")}</div>
      </div>
      <div class="table-action">
        <button class="button button-primary button-small" data-action="approve-registration" data-id="${registration.id}">Approve</button>
        <button class="button button-danger button-small" data-action="reject-registration" data-id="${registration.id}">Reject</button>
      </div>
    </div>`).join("") : `<div class="empty-state">No registrations are waiting for review.</div>`;
  return `<section class="panel section-spacer"><div class="panel-header"><div><h2 class="panel-title">New member registrations</h2><p class="panel-subtitle">Admin approval is required before a registration becomes an active profile</p></div><span class="badge badge-pending">${pending.length} pending</span></div><div class="activity-list">${rows}</div></section>`;
}

function filtered(items, searchFields) {
  if (!searchTerm) return items;
  const query = searchTerm.toLocaleLowerCase();
  return items.filter((item) => searchFields(item).some((value) => String(value || "").toLocaleLowerCase().includes(query)));
}

function renderDevices() {
  const allDevices = [...state.devices].sort((a, b) => b.createdAt - a.createdAt);
  if (state.role === "executive") {
    const statusCounts = allDevices.reduce((counts, device) => {
      counts[device.status] = (counts[device.status] || 0) + 1;
      return counts;
    }, {});
    const statuses = ["pending", "wiping", "ready", "matched", "assigned", "provided", "rejected"];
    const rows = statuses.map((status) => `<tr><td>${statusBadge(status)}</td><td>${statusCounts[status] || 0}</td></tr>`).join("");
    return `<div class="page-heading"><div><p class="heading-kicker">Program reporting</p><h1>Device pipeline</h1><p class="heading-description">Aggregate inventory progress, without personal donor or student records.</p></div></div>${roleNotice()}
      <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Devices by status</h2><p class="panel-subtitle">${allDevices.length} devices across the program.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>STATUS</th><th>DEVICES</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  }
  const student = previewStudent();
  const volunteerDeliveries = allDevices.filter((device) =>
    ["assigned", "provided"].includes(device.status) && volunteerFor(device)?.id === previewVolunteer()?.id
  );
  if (state.role === "student") {
    const device = student?.deviceId ? allDevices.find((item) => item.id === student.deviceId) : null;
    return `<div class="page-heading"><div><p class="heading-kicker">Your account</p><h1>My device</h1><p class="heading-description">Track the device matched to your student profile.</p></div></div>
      ${roleNotice()}
      ${device ? `<article class="delivery-card"><div class="delivery-card-header"><span class="record-icon" aria-hidden="true">▣</span><div class="record-main"><strong>${escapeHtml(deviceLabel(device))}</strong><p>${escapeHtml(device.condition)} condition · ready for learning</p></div>${statusBadge(device.status)}</div><div class="delivery-card-footer"><span class="helper-text">This device is matched to your student profile.</span></div></article>` : `<section class="panel"><div class="empty-state"><strong>No device matched yet</strong>Your assigned device will appear here when one is matched.</div></section>`}`;
  }
  const studentDevices = student?.deviceId ? allDevices.filter((device) => device.id === student.deviceId) : [];
  const donor = previewDonor();
  const donorDevices = donor ? allDevices.filter((device) => device.donorId === donor.id) : [];
  const visibleDevices = state.role === "volunteer" ? volunteerDeliveries : state.role === "student" ? studentDevices : state.role === "donor" ? donorDevices : allDevices;
  const devices = filtered(visibleDevices, (device) => {
    const donor = donorFor(device);
    const student = studentFor(device);
    return [device.make, device.model, device.condition, donor?.name, donor?.address, student?.name];
  });
  const rows = devices.length ? devices.map((device) => {
    const donor = donorFor(device);
    const student = studentFor(device);
    const volunteer = volunteerFor(device);
    const studentOptions = availableStudents(device);
    const volunteerOptions = availableVolunteers(device);
    let actions = "";
    if (state.role === "admin") {
      if (device.status === "pending") actions = `<button class="button button-primary button-small" data-action="approve" data-id="${device.id}">Approve</button><button class="button button-danger button-small" data-action="reject" data-id="${device.id}">Reject</button>`;
      else if (device.status === "wiping") actions = `<button class="button button-primary button-small" data-action="mark-ready" data-id="${device.id}">Confirm wipe</button>`;
      else if (device.status === "ready" && studentOptions.length) actions = `<button class="button button-primary button-small" data-action="match-student" data-id="${device.id}">Match student</button>`;
      else if (device.status === "ready") actions = `<span class="helper-text">No verified student nearby</span>`;
      else if (device.status === "matched" && volunteerOptions.length) actions = `<button class="button button-secondary button-small" data-action="assign-volunteer" data-id="${device.id}">Assign volunteer</button>`;
      else if (device.status === "matched") actions = `<span class="helper-text">No volunteer nearby</span>`;
      else if (device.status === "assigned") actions = `<span class="helper-text">With ${escapeHtml(volunteer?.name || "volunteer")}</span>`;
      else actions = `<span class="helper-text">Complete</span>`;
    } else if (state.role === "volunteer" && device.status === "assigned" && volunteer?.id === previewVolunteer()?.id) {
      actions = `<button class="button button-primary button-small" data-action="mark-provided" data-id="${device.id}">Mark provided</button>`;
    } else {
      actions = `<span class="helper-text">${device.status === "pending" ? "Awaiting admin" : "—"}</span>`;
    }
    return `<tr>
      <td><span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${escapeHtml(device.condition)} condition · $${Number(device.value).toLocaleString()}</span></span></td>
      <td>${escapeHtml(donor?.name || "Unknown")}<span class="secondary-cell">${escapeHtml(addressZip(donor?.address || "") || "Area not provided")}</span></td>
      <td>${statusBadge(device.status)}</td>
      <td>${state.role === "donor" ? (student ? `<span class="helper-text">${device.status === "provided" ? "Device provided" : "Student matched"}</span>` : "—") : student ? `<span class="primary-cell">${escapeHtml(student.name)}<span class="secondary-cell">${escapeHtml(student.studentId)}</span></span>` : "—"}</td>
      <td><div class="table-action">${actions}</div></td>
    </tr>`;
  }).join("") : `<tr><td colspan="5"><div class="empty-state"><strong>No matching devices</strong>Try a different search or donate a device.</div></td></tr>`;
  const deliveryCards = volunteerDeliveries.length ? volunteerDeliveries.map((device) => {
    const donor = donorFor(device);
    const student = studentFor(device);
    return `<article class="delivery-card">
      <div class="delivery-card-header">
        <span class="record-icon" aria-hidden="true">▣</span>
        <div class="record-main"><strong>${escapeHtml(deviceLabel(device))}</strong><p>${escapeHtml(device.condition)} condition · estimated value $${Number(device.value).toLocaleString()}</p></div>
        ${statusBadge(device.status)}
      </div>
      <div class="delivery-details">
        <div><span class="delivery-label">DELIVER TO</span><strong>${escapeHtml(student?.name || "Student not found")}</strong><span>${escapeHtml(student?.address || "Address unavailable")}</span></div>
        <div><span class="delivery-label">DEVICE DETAILS</span><strong>${escapeHtml(device.make)} ${escapeHtml(device.model)}</strong><span>${escapeHtml(device.condition)} condition · ${escapeHtml(addressZip(student?.address || "") || "Local area")}</span></div>
      </div>
      <div class="delivery-card-footer"><span class="location-note">⌖ Local match · ZIP ${escapeHtml(addressZip(student?.address || "") || "unavailable")}</span>${device.status === "assigned" ? `<button class="button button-primary button-small" data-action="mark-provided" data-id="${device.id}">Mark provided</button>` : statusBadge(device.status)}</div>
    </article>`;
  }).join("") : `<div class="panel"><div class="empty-state"><strong>No deliveries assigned yet</strong>Your assigned devices and student delivery details will appear here.</div></div>`;
  const volunteerDeliverySection = state.role === "volunteer"
    ? `<section class="delivery-section"><div class="panel-header"><div><h2 class="panel-title">My deliveries</h2><p class="panel-subtitle">See exactly which device to deliver and where it’s going.</p></div><span class="badge badge-assigned">${volunteerDeliveries.filter((device) => device.status === "assigned").length} assigned</span></div><div class="delivery-list">${deliveryCards}</div></section>`
    : "";
  const inventoryTable = state.role === "volunteer" ? "" : `
    <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>DONATED BY / ZIP</th><th>STATUS</th><th>STUDENT</th><th>NEXT STEP</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  const title = state.role === "volunteer" ? "My deliveries" : state.role === "student" ? "My device" : state.role === "donor" ? "My donations" : "Devices";
  const description = state.role === "volunteer" ? "Device and student details for your local deliveries." : state.role === "student" ? "Track the device matched to your student profile." : state.role === "donor" ? "Track the status of devices you have donated." : "From first donation to a student’s new learning companion.";
  return `<div class="page-heading"><div><p class="heading-kicker">${state.role === "volunteer" ? "Your assigned handoffs" : state.role === "donor" || state.role === "student" ? "Your account" : "Community inventory"}</p><h1>${title}</h1><p class="heading-description">${description}</p></div><div class="heading-actions">${state.role === "admin" || state.role === "donor" ? `<button class="button button-primary" data-action="new-device"><span aria-hidden="true">＋</span> Donate a device</button>` : ""}</div></div>
  ${roleNotice()}${["volunteer", "student", "donor"].includes(state.role) ? "" : `<div class="status-callout"><span aria-hidden="true">✳</span><span><strong>Local-first matching:</strong> a device is matched only to a verified student sharing the donor’s ZIP code. A volunteer in that same ZIP code can then be assigned to deliver it.</span></div>`}
  ${volunteerDeliverySection}
  ${state.role === "volunteer" ? "" : `<div class="toolbar"><label class="search-box"><span aria-hidden="true">⌕</span><input type="search" id="search-input" placeholder="Search devices, donors, students…" value="${escapeHtml(searchTerm)}" aria-label="Search devices" /></label><span class="helper-text">${devices.length} of ${state.devices.length} devices</span></div>`}
  ${inventoryTable}`;
}

function renderStudents() {
  const allStudents = [...state.students];
  const scopedStudents = state.role === "student"
    ? allStudents.filter((item) => item.id === previewStudent()?.id)
    : allStudents;
  const students = filtered(scopedStudents, (student) => [student.name, student.studentId, student.address]);
  const rows = students.length ? students.map((student) => {
    const device = state.devices.find((item) => item.id === student.deviceId);
    const canVerify = state.role === "admin" && !student.verified;
    return `<tr>
      <td><span class="primary-cell">${escapeHtml(student.name)}<span class="secondary-cell">${escapeHtml(student.address)}</span></span></td>
      <td><span class="primary-cell">${escapeHtml(student.studentId)}</span></td>
      <td>${statusBadge(student.verified ? "verified" : "unverified")}</td>
      <td>${device ? `<span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${statusLabel(device.status)}</span></span>` : `<span class="helper-text">No device yet</span>`}</td>
      <td>${canVerify ? `<button class="button button-secondary button-small" data-action="verify-student" data-id="${student.id}">Verify student</button>` : student.deviceId ? `<span class="badge badge-${device?.status === "provided" ? "provided" : "matched"}">${device?.status === "provided" ? "Device provided" : "Device matched"}</span>` : `<span class="helper-text">${student.verified ? "Eligible for local match" : "Needs verification"}</span>`}</td>
    </tr>`;
  }).join("") : `<tr><td colspan="5"><div class="empty-state"><strong>No matching students</strong>Add a student record to get started.</div></td></tr>`;
  const displayedRows = state.role === "student" ? students.map((student) => {
    const device = state.devices.find((item) => item.id === student.deviceId);
    return `<tr><td><span class="primary-cell">${escapeHtml(student.name)}<span class="secondary-cell">${escapeHtml(student.address)}</span></span></td><td><span class="primary-cell">${escapeHtml(student.studentId)}</span></td><td>${statusBadge(student.verified ? "verified" : "unverified")}</td><td>${device ? `<span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${statusLabel(device.status)}</span></span>` : `<span class="helper-text">No device yet</span>`}</td><td>${student.deviceId ? `<span class="badge badge-${device?.status === "provided" ? "provided" : "matched"}">${device?.status === "provided" ? "Device provided" : "Device matched"}</span>` : `<span class="helper-text">Waiting for a local match</span>`}</td></tr>`;
  }).join("") : rows;
  return `<div class="page-heading"><div><p class="heading-kicker">Learning access</p><h1>${state.role === "student" ? "My student record" : "Students"}</h1><p class="heading-description">${state.role === "student" ? "Your student ID verification and assigned device." : "Student ID records are verified before a device can be matched."}</p></div><div class="heading-actions">${state.role === "admin" ? `<button class="button button-primary" data-action="new-student"><span aria-hidden="true">＋</span> Add a student</button>` : ""}</div></div>
  ${roleNotice()}
  ${state.role === "admin" ? `<div class="status-callout"><span aria-hidden="true">⌑</span><span><strong>Student records:</strong> verify student IDs and match eligible students with devices. Use only fictitious records here—this browser-based demo is not a secure system for real student information.</span></div>` : ""}
  ${state.role === "student" ? "" : `<div class="toolbar"><label class="search-box"><span aria-hidden="true">⌕</span><input type="search" id="search-input" placeholder="Search student name or ID…" value="${escapeHtml(searchTerm)}" aria-label="Search students" /></label><span class="helper-text">${students.length} of ${state.students.length} students</span></div>`}
  <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>STUDENT</th><th>STUDENT ID</th><th>VERIFICATION</th><th>DEVICE</th><th>NEXT STEP</th></tr></thead><tbody>${displayedRows || `<tr><td colspan="5"><div class="empty-state"><strong>Student preview profile unavailable</strong>Ask an admin to set up a student profile for this demo.</div></td></tr>`}</tbody></table></div></section>`;
}

function renderPeople(type) {
  const isDonor = type === "donors";
  const role = isDonor ? "Donor" : "Volunteer";
  const profile = isDonor ? previewDonor() : previewVolunteer();
  const allPeople = [...state[type]];
  const scopedPeople = state.role === (isDonor ? "donor" : "volunteer")
    ? allPeople.filter((person) => person.id === profile?.id)
    : allPeople;
  const people = filtered(scopedPeople, (person) => [person.name, person.address, person.phone, person.email]);
  const rows = people.length ? people.map((person) => {
    const donatedCount = isDonor ? state.devices.filter((device) => device.donorId === person.id).length : 0;
    const assignments = !isDonor ? state.devices.filter((device) => device.volunteerId === person.id) : [];
    const summary = isDonor ? `${donatedCount} ${donatedCount === 1 ? "device" : "devices"} donated` : `${assignments.length} active deliveries`;
    return `<tr><td><span class="primary-cell">${escapeHtml(person.name)}<span class="secondary-cell">${escapeHtml(person.address)}</span></span></td><td>${escapeHtml(person.phone)}<span class="secondary-cell">${escapeHtml(person.email || "No email on file")}</span></td><td><span class="location-note">⌖ ${escapeHtml(addressZip(person.address) || "ZIP not provided")}</span></td><td><span class="primary-cell">${summary}</span></td></tr>`;
  }).join("") : `<tr><td colspan="4"><div class="empty-state"><strong>No matching ${role.toLowerCase()}s</strong>${role} records will appear here when they join the community.</div></td></tr>`;
  const actions = isDonor
    ? `${state.role === "admin" ? `<button class="button button-secondary" data-action="find-donor">Find returning donor</button><button class="button button-primary" data-action="new-donor"><span aria-hidden="true">＋</span> Add a donor</button>` : ""}`
    : state.role === "admin" ? `<button class="button button-primary" data-action="new-volunteer"><span aria-hidden="true">＋</span> Add a volunteer</button>` : "";
  return `<div class="page-heading"><div><p class="heading-kicker">The people behind the mission</p><h1>${role}s</h1><p class="heading-description">${isDonor ? "Connect donations with the neighbors who need them." : "Local volunteers help devices make the final trip to a student."}</p></div><div class="heading-actions">${actions}</div></div>${roleNotice()}
  ${isDonor && state.role === "donor" ? `<div class="status-callout"><span aria-hidden="true">♡</span><span><strong>Your existing donor profile:</strong> this view shows your contact information and your own donation history.</span></div>` : isDonor ? `<div class="status-callout"><span aria-hidden="true">♡</span><span><strong>Returning donors:</strong> find an existing profile by phone or email before creating a new record.</span></div>` : `<div class="status-callout"><span aria-hidden="true">⌖</span><span><strong>Local handoffs:</strong> volunteers are matched to devices in their ZIP code. A volunteer can only mark a delivery complete when it is assigned to them.</span></div>`}
  ${scopedPeople.length > 1 || state.role === "admin" ? `<div class="toolbar"><label class="search-box"><span aria-hidden="true">⌕</span><input type="search" id="search-input" placeholder="Search ${role.toLowerCase()}s…" value="${escapeHtml(searchTerm)}" aria-label="Search ${role.toLowerCase()}s" /></label><span class="helper-text">${people.length} of ${scopedPeople.length} ${role.toLowerCase()}s</span></div>` : ""}
  <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>${role.toUpperCase()} / ADDRESS</th><th>CONTACT</th><th>LOCAL AREA</th><th>COMMUNITY IMPACT</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

function render() {
  if (!ROLE_PAGES[state.role].includes(currentPage)) {
    currentPage = ROLE_HOME[state.role];
  }
  document.getElementById("breadcrumb-current").textContent = PAGE_NAMES[currentPage];
  document.getElementById("role-select").value = state.role;
  document.getElementById("role-avatar").textContent = ROLES[state.role].initial;
  document.getElementById("device-nav-count").textContent = String(state.devices.length);
  document.querySelectorAll(".nav-link").forEach((link) => {
    const allowed = ROLE_PAGES[state.role].includes(link.dataset.page);
    link.style.display = allowed ? "" : "none";
    link.setAttribute("aria-hidden", String(!allowed));
    link.classList.toggle("active", link.dataset.page === currentPage);
  });
  const delivered = state.devices.filter((device) => device.status === "provided").length;
  document.getElementById("impact-delivered").textContent = String(delivered);
  document.getElementById("impact-progress-fill").style.width = `${Math.min(100, delivered * 10)}%`;
  const renderers = {
    overview: renderOverview,
    devices: renderDevices,
    students: renderStudents,
    donors: () => renderPeople("donors"),
    volunteers: () => renderPeople("volunteers"),
  };
  pageContent.innerHTML = renderers[currentPage]();
}

function field(name, label, type = "text", options = {}) {
  const required = options.required === false ? "" : "required";
  const full = options.full ? " full-width" : "";
  const placeholder = options.placeholder ? ` placeholder="${escapeHtml(options.placeholder)}"` : "";
  const inputType = type === "textarea" ? "textarea" : type;
  const value = options.value ? ` value="${escapeHtml(options.value)}"` : "";
  let control;
  if (type === "select") {
    const choices = options.choices.map((choice) => `<option value="${escapeHtml(choice)}">${escapeHtml(choice)}</option>`).join("");
    control = `<select name="${name}" ${required}>${choices}</select>`;
  } else if (inputType === "textarea") {
    control = `<textarea name="${name}" ${required}${placeholder}></textarea>`;
  } else {
    control = `<input type="${type}" name="${name}" ${required}${placeholder}${value}${options.min !== undefined ? ` min="${options.min}"` : ""}${options.step ? ` step="${options.step}"` : ""}${options.maxLength ? ` maxlength="${options.maxLength}"` : ""} />`;
  }
  return `<div class="field${full}"><label for="field-${name}">${label}${required ? " *" : ""}</label>${control.replace(`name="${name}"`, `id="field-${name}" name="${name}"`)}</div>`;
}

function openForm(title, eyebrow, fields, submitLabel, submitHandler, note = "") {
  document.getElementById("dialog-title").textContent = title;
  document.getElementById("dialog-eyebrow").textContent = eyebrow;
  document.getElementById("form-fields").innerHTML = fields;
  document.getElementById("form-submit").innerHTML = `${escapeHtml(submitLabel)} <span aria-hidden="true">→</span>`;
  document.getElementById("form-note").textContent = note;
  recordForm.onsubmit = (event) => {
    event.preventDefault();
    if (!recordForm.reportValidity()) return;
    const values = Object.fromEntries(new FormData(recordForm).entries());
    try {
      submitHandler(values);
      formDialog.close();
      render();
    } catch (error) {
      console.error("Could not complete this action.", error);
      showToast(error.message || "This action could not be completed.", true);
    }
  };
  formDialog.showModal();
}

function nextId() {
  const id = state.nextId;
  state.nextId += 1;
  return id;
}

function addEvent(text) {
  state.events.push({ text, time: Date.now() });
  state.events = state.events.slice(-50);
}

function openNewDevice() {
  const donorFields = state.role === "admin" ? `
    ${field("donorName", "Donor name")}
    ${field("donorPhone", "Phone number", "tel", { placeholder: "(555) 555-0123" })}
    ${field("donorAddress", "Donor address (include ZIP code)", "text", { full: true, placeholder: "Street, city, state, ZIP" })}
    ${field("donorEmail", "Email (for returning donor lookup)", "email", { required: false, full: true })}
  ` : `
    ${field("donorLookup", "Your existing phone number or email", "text", { full: true, placeholder: "Enter contact details on your donor profile" })}
  `;
  const deviceFields = `
    ${field("make", "Device make", "text", { placeholder: "e.g. Lenovo" })}
    ${field("model", "Model", "text", { placeholder: "e.g. ThinkPad T14" })}
    ${field("condition", "Condition", "select", { choices: ["Excellent", "Very good", "Good", "Fair"] })}
    ${field("value", "Estimated value ($)", "number", { min: 0, step: "0.01" })}
  `;
  const fields = `${donorFields}<div class="field full-width"><div class="helper-text">Device details</div></div>${deviceFields}`;
  const returningNote = state.role === "donor"
    ? "Returning donors are looked up by contact details and linked to their existing profile; a new donor record is created only if no match is found."
    : "New submissions start in admin review. An admin must approve or reject each donated device.";
  openForm("Donate a device", "COMMUNITY DONATION", fields, "Submit for review", (values) => {
    let donor;
    if (state.role === "donor") {
      const lookup = String(values.donorLookup).trim().toLocaleLowerCase();
      donor = state.donors.find((item) => item.phone.toLocaleLowerCase() === lookup || (item.email && item.email.toLocaleLowerCase() === lookup));
      if (!donor) {
        throw new Error("No existing donor profile matches that phone number or email. Ask an admin to add your profile; this submission won't create a duplicate.");
      }
    } else {
      const email = String(values.donorEmail || "").trim().toLocaleLowerCase();
      const phone = String(values.donorPhone).trim();
      donor = state.donors.find((item) =>
        (email && item.email && item.email.toLocaleLowerCase() === email) ||
        item.phone.replace(/\D/g, "") === phone.replace(/\D/g, "")
      );
      if (donor) {
        donor.name = String(values.donorName).trim();
        donor.address = String(values.donorAddress).trim();
        donor.phone = phone;
        if (email) donor.email = email;
      } else {
        donor = {
          id: nextId(),
          name: String(values.donorName).trim(),
          address: String(values.donorAddress).trim(),
          phone,
          email,
        };
        state.donors.push(donor);
      }
    }
    const device = {
      id: nextId(),
      donorId: donor.id,
      make: String(values.make).trim(),
      model: String(values.model).trim(),
      condition: values.condition,
      value: Number(values.value),
      status: "pending",
      studentId: null,
      volunteerId: null,
      createdAt: Date.now(),
    };
    state.devices.push(device);
    addEvent(`${deviceLabel(device)} was submitted by ${donor.name}.`);
    saveState();
    showToast("Donation submitted for admin review.");
  }, returningNote);
}

function openNewPerson(type) {
  const isStudent = type === "student";
  const title = isStudent ? "Add a student" : type === "donor" ? "Add a donor" : "Add a volunteer";
  const fields = isStudent
    ? `${field("name", "Student name")}${field("studentId", "Student ID", "text", { placeholder: "e.g. ST-20440" })}${field("address", "Student address (include ZIP code)", "text", { full: true, placeholder: "Street, city, state, ZIP" })}${field("verified", "Student verification", "select", { choices: ["Unverified", "Verified"] })}`
    : `${field("name", "Full name")}${field("phone", "Phone number", "tel", { placeholder: "(555) 555-0123" })}${field("address", "Home address (include ZIP code)", "text", { full: true, placeholder: "Street, city, state, ZIP" })}${field("email", "Email", "email", { required: false, full: true })}`;
  const submitLabel = isStudent ? "Save student" : `Save ${type}`;
  openForm(title, isStudent ? "STUDENT RECORD" : "COMMUNITY MEMBER", fields, submitLabel, (values) => {
    if (isStudent) {
      const studentId = String(values.studentId).trim();
      if (state.students.some((student) => student.studentId.toLocaleLowerCase() === studentId.toLocaleLowerCase())) {
        throw new Error("That student ID already exists. Each student must have a unique ID.");
      }
      state.students.push({
        id: nextId(),
        name: String(values.name).trim(),
        studentId,
        address: String(values.address).trim(),
        verified: values.verified === "Verified",
        deviceId: null,
        createdAt: Date.now(),
      });
      addEvent(`${String(values.name).trim()} was added to the student list.`);
    } else {
      const person = {
        id: nextId(),
        name: String(values.name).trim(),
        phone: String(values.phone).trim(),
        address: String(values.address).trim(),
        email: String(values.email || "").trim().toLocaleLowerCase(),
      };
      const collection = type === "donor" ? state.donors : state.volunteers;
      if (person.email && collection.some((item) => item.email?.toLocaleLowerCase() === person.email)) {
        throw new Error(`A ${type} with that email already exists.`);
      }
      collection.push({ id: nextId(), ...person });
      addEvent(`${person.name} joined as a ${type}.`);
    }
    saveState();
    showToast(`${isStudent ? "Student" : type[0].toUpperCase() + type.slice(1)} saved.`);
  });
}

function openRegistration() {
  const fields = `
    ${field("role", "I want to join as", "select", { choices: ["Student", "Donor", "Volunteer"] })}
    ${field("name", "Full name")}
    ${field("phone", "Phone number", "tel", { placeholder: "(555) 555-0123" })}
    ${field("email", "Email address", "email", { full: true })}
    ${field("address", "Home address (include ZIP code)", "text", { full: true, placeholder: "Street, city, state, ZIP" })}
    ${field("studentId", "Student ID (students only)", "text", { required: false, full: true, placeholder: "Enter your school-issued student ID" })}
  `;
  openForm("Join the Kindred community", "COMMUNITY REGISTRATION", fields, "Submit registration", (values) => {
    const role = String(values.role).toLocaleLowerCase();
    const name = String(values.name).trim();
    const phone = String(values.phone).trim();
    const email = String(values.email).trim().toLocaleLowerCase();
    const address = String(values.address).trim();
    const studentId = String(values.studentId || "").trim();

    if (!addressZip(address)) {
      throw new Error("Include a 5-digit ZIP code so the community can match nearby students, donors, and volunteers.");
    }
    if (role === "student" && !studentId) {
      throw new Error("Students must provide a student ID so an admin can verify eligibility.");
    }
    if (role === "donor") {
      const returningDonor = state.donors.find((donor) =>
        donor.phone.replace(/\D/g, "") === phone.replace(/\D/g, "") ||
        (donor.email && donor.email.toLocaleLowerCase() === email)
      );
      if (returningDonor) {
        showToast(`Welcome back, ${returningDonor.name}. Your existing donor profile is already on file.`);
        return;
      }
    }

    const duplicatePending = state.registrations.some((registration) =>
      registration.status === "pending" &&
      registration.role === role &&
      (registration.email === email || registration.phone.replace(/\D/g, "") === phone.replace(/\D/g, ""))
    );
    if (duplicatePending) throw new Error("A registration with that contact information is already waiting for admin review.");
    if (role === "student" && state.students.some((student) => student.studentId.toLocaleLowerCase() === studentId.toLocaleLowerCase())) {
      throw new Error("That student ID already has a profile. Contact an admin if you need help accessing it.");
    }
    const registration = { id: nextId(), role, name, phone, email, address, studentId, status: "pending", createdAt: Date.now() };
    state.registrations.push(registration);
    addEvent(`${name} registered as a ${role}; admin review is required.`);
    saveState();
    showToast("Registration submitted. An admin must approve it before the profile is activated.");
  }, "Student registrations require an ID check. All new registrations are reviewed by an admin before joining the active community.");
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

function performAction(action, id) {
  const device = state.devices.find((item) => item.id === id);
  const student = state.students.find((item) => item.id === id);
  const registration = state.registrations.find((item) => item.id === id);
  const registrationAction = action === "approve-registration" || action === "reject-registration";
  if (registrationAction && !registration) throw new Error("This registration no longer exists.");
  if (!registrationAction && action !== "verify-student" && !device) throw new Error("This device record no longer exists.");
  if (action === "approve-registration" || action === "reject-registration" || action === "approve" || action === "reject" || action === "mark-ready" || action === "match-student" || action === "assign-volunteer" || action === "verify-student") {
    if (state.role !== "admin") throw new Error("Only an admin can review donations or verify students.");
  }
  if (action === "approve-registration" || action === "reject-registration") {
    if (!registration || registration.status !== "pending") throw new Error("This registration is no longer waiting for review.");
    if (action === "reject-registration") {
      registration.status = "rejected";
      addEvent(`${registration.name}'s ${registration.role} registration was rejected by an admin.`);
      showToast("Registration rejected.");
    } else {
      if (registration.role === "student") {
        if (state.students.some((item) => item.studentId.toLocaleLowerCase() === registration.studentId.toLocaleLowerCase())) {
          throw new Error("A student profile with that ID already exists.");
        }
        state.students.push({
          id: nextId(),
          name: registration.name,
          studentId: registration.studentId,
          address: registration.address,
          verified: true,
          deviceId: null,
          createdAt: Date.now(),
        });
      } else {
        const collection = registration.role === "donor" ? state.donors : state.volunteers;
        const duplicate = collection.find((item) =>
          item.email?.toLocaleLowerCase() === registration.email ||
          item.phone.replace(/\D/g, "") === registration.phone.replace(/\D/g, "")
        );
        if (!duplicate) {
          collection.push({
            id: nextId(),
            name: registration.name,
            address: registration.address,
            phone: registration.phone,
            email: registration.email,
          });
        }
      }
      registration.status = "approved";
      addEvent(`${registration.name}'s ${registration.role} registration was approved by an admin.`);
      showToast(`${registration.name}'s ${registration.role} profile is now active.`);
    }
  } else if (action === "approve") {
    if (device.status !== "pending") throw new Error("Only a pending donation can be approved.");
    device.status = "wiping";
    addEvent(`${deviceLabel(device)} was approved and is awaiting a secure wipe.`);
    showToast("Device approved. Wipe and check it before marking it ready.");
  } else if (action === "reject") {
    if (device.status !== "pending") throw new Error("Only a pending donation can be rejected.");
    device.status = "rejected";
    addEvent(`${deviceLabel(device)} was rejected during admin review.`);
    showToast("Device rejected.");
  } else if (action === "mark-ready") {
    if (device.status !== "wiping") throw new Error("Only an approved device awaiting a wipe can be marked ready.");
    device.status = "ready";
    addEvent(`${deviceLabel(device)} was wiped and marked ready to use.`);
    showToast("Device marked wiped and ready to use.");
  } else if (action === "verify-student") {
    if (!student) throw new Error("This student record no longer exists.");
    if (student.verified) throw new Error("This student is already verified.");
    student.verified = true;
    addEvent(`${student.name}'s student ID was verified by an admin.`);
    showToast("Student verification confirmed.");
  } else if (action === "match-student") {
    if (device.status !== "ready") throw new Error("Only a ready device can be matched.");
    const candidates = availableStudents(device);
    if (!candidates.length) throw new Error("No verified, unassigned student shares this donor's ZIP code.");
    const options = candidates.map((item) => `${item.name} (${item.studentId})`).join("\n");
    const choice = window.prompt(`Choose a verified local student:\n${options}\n\nEnter the student's ID:`, candidates[0].studentId);
    if (!choice) return;
    const matched = candidates.find((item) => item.studentId.toLocaleLowerCase() === choice.trim().toLocaleLowerCase());
    if (!matched) throw new Error("Choose a student ID from the nearby verified list.");
    matched.deviceId = device.id;
    device.studentId = matched.id;
    device.status = "matched";
    addEvent(`${deviceLabel(device)} was matched with ${matched.name}.`);
    showToast(`${matched.name} is matched with this device.`);
  } else if (action === "assign-volunteer") {
    if (device.status !== "matched") throw new Error("Match the device to a student before assigning a volunteer.");
    const candidates = availableVolunteers(device);
    if (!candidates.length) throw new Error("No available volunteer shares this donor's ZIP code.");
    const options = candidates.map((item) => `${item.name} (${item.phone})`).join("\n");
    const choice = window.prompt(`Choose a local volunteer:\n${options}\n\nEnter the volunteer's phone number:`, candidates[0].phone);
    if (!choice) return;
    const assigned = candidates.find((item) => item.phone.replace(/\D/g, "") === choice.replace(/\D/g, ""));
    if (!assigned) throw new Error("Choose a volunteer phone number from the nearby list.");
    device.volunteerId = assigned.id;
    device.status = "assigned";
    addEvent(`${assigned.name} was assigned to deliver ${deviceLabel(device)} to ${studentFor(device)?.name || "the matched student"}.`);
    showToast(`${assigned.name} is assigned to this delivery.`);
  } else if (action === "mark-provided") {
    if (state.role !== "volunteer") throw new Error("Only a volunteer can confirm their assigned delivery.");
    const volunteer = volunteerFor(device);
    if (device.status !== "assigned" || volunteer?.id !== previewVolunteer()?.id) {
      throw new Error("You can only confirm a delivery assigned to your volunteer profile.");
    }
    const student = studentFor(device);
    if (!student || !student.verified) throw new Error("A verified student must be matched before delivery.");
    device.status = "provided";
    addEvent(`${volunteer.name} delivered a ${deviceLabel(device)} to ${student.name}.`);
    showToast("Delivery marked complete. The student now has a device.");
  } else {
    throw new Error("This action is not available.");
  }
  saveState();
  render();
}

document.addEventListener("click", (event) => {
  const target = event.target.closest("button");
  if (!target) return;
  if (target.matches("[data-close-dialog]")) {
    formDialog.close();
    return;
  }
  if (target.dataset.page || target.dataset.pageLink) {
    const requestedPage = target.dataset.page || target.dataset.pageLink;
    if (!ROLE_PAGES[state.role].includes(requestedPage)) {
      showToast("This section is not available in your current role.", true);
      return;
    }
    currentPage = requestedPage;
    searchTerm = "";
    render();
    return;
  }
  const action = target.dataset.action;
  if (!action) return;
  try {
    if (action === "new-device") openNewDevice();
    else if (action === "new-student") openNewPerson("student");
    else if (action === "new-donor") openNewPerson("donor");
    else if (action === "new-volunteer") openNewPerson("volunteer");
    else if (action === "register") openRegistration();
    else if (action === "find-donor") findReturningDonor();
    else performAction(action, Number(target.dataset.id));
  } catch (error) {
    console.error("Could not complete this action.", error);
    showToast(error.message || "This action could not be completed.", true);
  }
});

document.getElementById("role-select").addEventListener("change", (event) => {
  state.role = event.target.value;
  currentPage = ROLE_HOME[state.role];
  searchTerm = "";
  saveState();
  render();
  showToast(`Previewing ${ROLES[state.role].label.toLowerCase()} access.`);
});

pageContent.addEventListener("input", (event) => {
  if (event.target.id === "search-input") {
    const cursorPosition = event.target.selectionStart;
    searchTerm = event.target.value;
    render();
    const search = document.getElementById("search-input");
    search.focus();
    search.setSelectionRange(cursorPosition, cursorPosition);
  }
});

render();
