// Owner: Anabel

"use strict";

const STORAGE_KEY = "kindred-community-prototype-v1";
const ROLES = {
  admin: { label: "Admin", initial: "A" },
  donor: { label: "Donor", initial: "D" },
  executive: { label: "Pickup Executive", initial: "P" },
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
const LEGACY_DEVICE_STATUSES = {
  wiping: "approved",
  ready: "ready",
  matched: "matched",
  assigned: "pickup_assigned",
  provided: "delivered",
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
    executives: [
      { id: 15, name: "Ana Brooks", phone: "(503) 555-0161", locality: "North Portland", address: "14 Cedar Avenue, Portland, OR 97205" },
      { id: 16, name: "Jordan Lee", phone: "(503) 555-0162", locality: "Central Portland", address: "206 Pine Street, Portland, OR 97205" },
      { id: 17, name: "Riley Morgan", phone: "(503) 555-0163", locality: "East Portland", address: "83 Oak Street, Portland, OR 97204" },
    ],
    registrations: [],
    students: [
      { id: 6, name: "Maya Johnson", studentId: "ST-20418", address: "44 North Street, Portland, OR 97205", verified: true, deviceId: 10, createdAt: now - 86400000 },
      { id: 7, name: "Ethan Williams", studentId: "ST-20423", address: "310 Park Avenue, Portland, OR 97205", verified: true, deviceId: 14, createdAt: now - 3600000 },
      { id: 8, name: "Sofia Garcia", studentId: "ST-20431", address: "81 Market Street, Portland, OR 97204", verified: false, deviceId: null, createdAt: now - 900000 },
      { id: 9, name: "Noah Davis", studentId: "ST-20438", address: "75 Birch Street, Portland, OR 97205", verified: true, deviceId: null, createdAt: now - 600000 },
    ],
    devices: [
      { id: 10, donorId: 1, make: "Apple", model: "MacBook Air", condition: "Good", value: 450, status: "picked_up", executiveId: 15, studentId: 6, volunteerId: 4, createdAt: now - 86400000 * 8 },
      { id: 11, donorId: 1, make: "Dell", model: "Latitude 5420", condition: "Good", value: 320, status: "pickup_assigned", executiveId: 15, studentId: null, volunteerId: null, createdAt: now - 3600000 * 30 },
      { id: 12, donorId: 2, make: "Lenovo", model: "ThinkPad T14", condition: "Very good", value: 390, status: "pending", executiveId: null, studentId: null, volunteerId: null, createdAt: now - 3600000 * 5 },
      { id: 13, donorId: 3, make: "HP", model: "ProBook 450", condition: "Fair", value: 180, status: "approved", executiveId: null, studentId: null, volunteerId: null, createdAt: now - 86400000 },
      { id: 14, donorId: 2, make: "Microsoft", model: "Surface Laptop 4", condition: "Good", value: 280, status: "rejected", executiveId: null, studentId: 7, volunteerId: 4, createdAt: now - 3600000 * 12 },
    ],
    events: [
      { text: "Ana Brooks picked up a MacBook Air from Olivia Chen.", time: now - 86400000 },
      { text: "Dell Latitude 5420 was assigned to Ana Brooks for pickup.", time: now - 3600000 * 30 },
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
      const initialState = createInitialState();
      return {
        ...initialState,
        ...parsed,
        executives: Array.isArray(parsed.executives) ? parsed.executives : initialState.executives,
        devices: parsed.devices.map((device) => {
          const status = LEGACY_DEVICE_STATUSES[device.status] || device.status;
          const executiveId = device.executiveId !== undefined
            ? device.executiveId
            : ["pickup_assigned", "picked_up"].includes(status)
              ? initialState.executives[0].id
              : null;
          return { ...device, status, executiveId };
        }),
        registrations: Array.isArray(parsed.registrations) ? parsed.registrations : [],
      };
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

function executiveFor(device) {
  return state.executives.find((executive) => executive.id === device.executiveId);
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

function previewExecutive() {
  return state.executives.find((executive) => executive.id === 15) || state.executives[0] || null;
}

function availableExecutives(device) {
  const donor = donorFor(device);
  if (!donor) return [];
  const zip = addressZip(donor.address);
  return [...state.executives].sort((left, right) => {
    const leftLocal = addressZip(left.address) === zip ? 0 : 1;
    const rightLocal = addressZip(right.address) === zip ? 0 : 1;
    return leftLocal - rightLocal;
  });
}

function verifiedStudentsInZip(device) {
  const donor = donorFor(device);
  const zip = addressZip(donor?.address || "");
  if (!zip) return [];
  return state.students.filter((student) =>
    student.verified &&
    !student.deviceId &&
    addressZip(student.address) === zip
  );
}

function approvedVolunteersInZip(device) {
  const student = studentFor(device);
  const zip = addressZip(student?.address || "");
  if (!zip) return [];
  return state.volunteers.filter((volunteer) => addressZip(volunteer.address) === zip);
}

function statusLabel(status) {
  return ({
    pending: "Pending review",
    approved: "Approved",
    pickup_assigned: "Pickup assigned",
    picked_up: "Picked up",
    ready: "Ready",
    matched: "Matched",
    delivered: "Delivered",
    rejected: "Rejected",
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
    executive: "Pickup Executive access: view assigned pickups and confirm when a device has been picked up.",
    volunteer: "Volunteer preview profile: Sam Taylor. View community member and device information.",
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
  const approved = state.devices.filter((device) => device.status === "approved").length;
  const pickupAssigned = state.devices.filter((device) => device.status === "pickup_assigned").length;
  const pickedUp = state.devices.filter((device) => device.status === "picked_up").length;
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
      <article class="metric-card"><div class="metric-top"><span>Approved for pickup</span><span class="metric-icon" aria-hidden="true">▣</span></div><div class="metric-value">${approved}</div><div class="metric-note">Waiting for a pickup executive</div></article>
      <article class="metric-card"><div class="metric-top"><span>Pickup assigned</span><span class="metric-icon" aria-hidden="true">⌖</span></div><div class="metric-value">${pickupAssigned}</div><div class="metric-note">Pickup executives on the way</div></article>
      <article class="metric-card"><div class="metric-top"><span>Devices picked up</span><span class="metric-icon gold" aria-hidden="true">✓</span></div><div class="metric-value">${pickedUp}</div><div class="metric-note">Completed community pickups</div></article>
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
      <div class="panel-header"><div><h2 class="panel-title">From donation to pickup</h2><p class="panel-subtitle">Every donated device follows a clear, accountable path</p></div><button class="button-link" data-page-link="devices">Manage devices →</button></div>
      <div class="workflow-strip">
        <div class="workflow-step ${pending ? "is-current" : "is-done"}"><span class="step-number">1</span><span>Admin review</span></div>
        <div class="workflow-step ${approved ? "is-current" : pickupAssigned || pickedUp ? "is-done" : ""}"><span class="step-number">2</span><span>Approve donation</span></div>
        <div class="workflow-step ${pickupAssigned ? "is-current" : pickedUp ? "is-done" : ""}"><span class="step-number">3</span><span>Assign pickup executive</span></div>
        <div class="workflow-step ${pickedUp ? "is-done" : ""}"><span class="step-number">4</span><span>Confirm pickup</span></div>
      </div>
    </section>`;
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

function filtered(items, searchFields) {
  if (!searchTerm) return items;
  const query = searchTerm.toLocaleLowerCase();
  return items.filter((item) => searchFields(item).some((value) => String(value || "").toLocaleLowerCase().includes(query)));
}

function renderDevices() {
  const allDevices = [...state.devices].sort((a, b) => b.createdAt - a.createdAt);
  if (state.role === "executive") {
    return renderExecutiveDevices(allDevices);
  }
  const student = previewStudent();
  const volunteerDeliveries = allDevices.filter((device) =>
    ["matched", "delivered"].includes(device.status) && volunteerFor(device)?.id === previewVolunteer()?.id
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
    const executive = executiveFor(device);
    return [device.make, device.model, device.condition, donor?.name, donor?.address, student?.name, executive?.name, executive?.locality];
  });
  const rows = devices.length ? devices.map((device) => {
    const donor = donorFor(device);
    const executive = executiveFor(device);
    const executiveOptions = availableExecutives(device);
    let actions = "";
    if (state.role === "admin") {
      if (device.status === "pending") actions = `<button class="button button-primary button-small" data-action="approve" data-id="${device.id}">Approve</button><button class="button button-danger button-small" data-action="reject" data-id="${device.id}">Reject</button>`;
      else if (device.status === "approved") {
        const executiveOptions = availableExecutives(device);
        actions = executiveOptions.length
          ? `<button class="button button-primary button-small" data-action="assign-executive" data-id="${device.id}">Assign pickup</button>`
          : `<span class="helper-text">No pickup executives available</span>`;
      } else if (device.status === "pickup_assigned") actions = `<span class="helper-text">Assigned to ${escapeHtml(executive?.name || "pickup executive")}</span>`;
      else if (device.status === "picked_up") actions = `<button class="button button-primary button-small" data-action="confirm-ready" data-id="${device.id}">Confirm wipe · Ready</button>`;
      else if (device.status === "ready") {
        const matches = verifiedStudentsInZip(device);
        actions = matches.length
          ? `<button class="button button-primary button-small" data-action="match-student" data-id="${device.id}">Match student</button>`
          : `<span class="helper-text">No verified student in donor's ZIP</span>`;
      } else if (device.status === "matched") {
        const volunteers = approvedVolunteersInZip(device);
        const studentZip = addressZip(studentFor(device)?.address || "");
        actions = volunteers.length
          ? `<button class="button button-primary button-small" data-action="assign-volunteer" data-id="${device.id}">Assign volunteer</button>`
          : `<span class="helper-text">No approved volunteer in student ZIP ${escapeHtml(studentZip || "missing")}. Try again after a nearby volunteer joins.</span>`;
      } else if (device.status === "delivered") actions = `<span class="helper-text">Delivery complete</span>`;
      else actions = `<span class="helper-text">Rejected</span>`;
    } else if (state.role === "volunteer") {
      actions = device.status === "matched" && device.volunteerId === previewVolunteer()?.id
        ? `<button class="button button-primary button-small" data-action="mark-delivered" data-id="${device.id}">Mark delivered</button>`
        : device.status === "delivered"
          ? `<span class="helper-text">Delivery complete</span>`
          : `<span class="helper-text">Awaiting volunteer assignment</span>`;
    } else {
      actions = `<span class="helper-text">${device.status === "pending" ? "Awaiting admin" : "—"}</span>`;
    }
    return `<tr>
      <td><span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${escapeHtml(device.condition)} condition · $${Number(device.value).toLocaleString()}</span></span></td>
      <td>${escapeHtml(donor?.name || "Unknown")}<span class="secondary-cell">${escapeHtml(addressZip(donor?.address || "") || "Area not provided")}</span></td>
      <td>${statusBadge(device.status)}</td>
      <td>${executive ? `<span class="primary-cell">${escapeHtml(executive.name)}<span class="secondary-cell">${escapeHtml(executive.locality)}</span></span>` : "—"}</td>
      <td><div class="table-action">${actions}</div></td>
    </tr>`;
  }).join("") : `<tr><td colspan="5"><div class="empty-state"><strong>No matching devices</strong>Try a different search or donate a device.</div></td></tr>`;
  const deliveryCards = volunteerDeliveries.length ? volunteerDeliveries.map((device) => {
    const donor = donorFor(device);
    const executive = executiveFor(device);
    return `<article class="delivery-card">
      <div class="delivery-card-header">
        <span class="record-icon" aria-hidden="true">▣</span>
        <div class="record-main"><strong>${escapeHtml(deviceLabel(device))}</strong><p>${escapeHtml(device.condition)} condition · estimated value $${Number(device.value).toLocaleString()}</p></div>
        ${statusBadge(device.status)}
      </div>
      <div class="delivery-details">
        <div><span class="delivery-label">DONATED BY</span><strong>${escapeHtml(donor?.name || "Donor not found")}</strong><span>${escapeHtml(donor?.address || "Address unavailable")}</span></div>
        <div><span class="delivery-label">PICKUP EXECUTIVE</span><strong>${escapeHtml(executive?.name || "Not assigned")}</strong><span>${escapeHtml(executive?.locality || "")}</span></div>
      </div>
      <div class="delivery-card-footer"><span class="location-note">⌖ Donor ZIP ${escapeHtml(addressZip(donor?.address || "") || "unavailable")}</span><div class="table-action">${device.status === "matched" && device.volunteerId === previewVolunteer()?.id ? `<button class="button button-primary button-small" data-action="mark-delivered" data-id="${device.id}">Mark delivered</button>` : statusBadge(device.status)}</div></div>
    </article>`;
  }).join("") : `<div class="panel"><div class="empty-state"><strong>No device activity yet</strong>Devices associated with your profile will appear here.</div></div>`;
  const volunteerDeliverySection = state.role === "volunteer"
    ? `<section class="delivery-section"><div class="panel-header"><div><h2 class="panel-title">Devices linked to my profile</h2><p class="panel-subtitle">Review their pickup status and pickup executive.</p></div><span class="badge badge-pickup_assigned">${volunteerDeliveries.filter((device) => device.status === "pickup_assigned").length} pickup assigned</span></div><div class="delivery-list">${deliveryCards}</div></section>`
    : "";
  const inventoryTable = state.role === "volunteer" ? "" : `
    <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>DONATED BY / ZIP</th><th>STATUS</th><th>PICKUP EXECUTIVE</th><th>NEXT STEP</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
  const title = state.role === "volunteer" ? "My devices" : state.role === "student" ? "My device" : state.role === "donor" ? "My donations" : "Devices";
  const description = state.role === "volunteer" ? "Device records associated with your volunteer profile." : state.role === "student" ? "Track the device matched to your student profile." : state.role === "donor" ? "Track the status of devices you have donated." : "From donation review to pickup.";
  return `<div class="page-heading"><div><p class="heading-kicker">${state.role === "volunteer" ? "Your profile activity" : state.role === "donor" || state.role === "student" ? "Your account" : "Community inventory"}</p><h1>${title}</h1><p class="heading-description">${description}</p></div><div class="heading-actions">${state.role === "admin" || state.role === "donor" ? `<button class="button button-primary" data-action="new-device"><span aria-hidden="true">＋</span> Donate a device</button>` : ""}</div></div>
  ${roleNotice()}${["volunteer", "student", "donor"].includes(state.role) ? "" : `<div class="status-callout"><span aria-hidden="true">✳</span><span><strong>Local-first pickup:</strong> approved devices are assigned to a pickup executive in the donor’s ZIP code.</span></div>`}
  ${volunteerDeliverySection}
  ${state.role === "volunteer" ? "" : `<div class="toolbar"><label class="search-box"><span aria-hidden="true">⌕</span><input type="search" id="search-input" placeholder="Search devices, donors, students…" value="${escapeHtml(searchTerm)}" aria-label="Search devices" /></label><span class="helper-text">${devices.length} of ${state.devices.length} devices</span></div>`}
  ${inventoryTable}`;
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
  const delivered = state.devices.filter((device) => device.status === "picked_up").length;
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
      executiveId: null,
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

function performAction(action, id) {
  const device = state.devices.find((item) => item.id === id);
  const student = state.students.find((item) => item.id === id);
  const registration = state.registrations.find((item) => item.id === id);
  const registrationAction = action === "approve-registration" || action === "reject-registration";
  if (registrationAction && !registration) throw new Error("This registration no longer exists.");
  if (!registrationAction && action !== "verify-student" && !device) throw new Error("This device record no longer exists.");
  if (registrationAction || ["approve", "reject", "assign-executive", "verify-student", "confirm-ready", "match-student", "assign-volunteer"].includes(action)) {
    if (state.role !== "admin") throw new Error("Only an admin can review donations, assign pickups or delivery, or verify students.");
  }
  if (action === "approve-registration" || action === "reject-registration") {
    if (!registration || registration.status !== "pending") throw new Error("This registration is no longer waiting for review.");
    if (action === "reject-registration") {
      registration.status = "rejected";
      addEvent(`${registration.name}'s ${registration.role} registration was rejected by an admin.`);
      showToast("Registration rejected.");
    } else {
      let approvedDonorId;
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
          const profile = {
            id: nextId(),
            name: registration.name,
            address: registration.address,
            phone: registration.phone,
            email: registration.email,
          };
          collection.push(profile);
          if (registration.role === "donor") approvedDonorId = profile.id;
        } else if (registration.role === "donor") {
          approvedDonorId = duplicate.id;
        }
      }
      registration.status = "approved";
      addEvent(`${registration.name}'s ${registration.role} registration was approved by an admin.`);
      showToast(registration.role === "donor"
        ? `${registration.name}'s donor profile is now active. Donor ID: ${approvedDonorId}`
        : `${registration.name}'s ${registration.role} profile is now active.`);
    }
  } else if (action === "approve") {
    if (device.status !== "pending") throw new Error("Only a pending donation can be approved.");
    device.status = "approved";
    addEvent(`${deviceLabel(device)} was approved for pickup.`);
    showToast("Device approved for pickup.");
  } else if (action === "reject") {
    if (device.status !== "pending") throw new Error("Only a pending donation can be rejected.");
    device.status = "rejected";
    addEvent(`${deviceLabel(device)} was rejected during admin review.`);
    showToast("Device rejected.");
  } else if (action === "verify-student") {
    if (!student) throw new Error("This student record no longer exists.");
    if (student.verified) throw new Error("This student is already verified.");
    student.verified = true;
    addEvent(`${student.name}'s student ID was verified by an admin.`);
    showToast("Student verification confirmed.");
  } else if (action === "assign-executive") {
    if (device.status !== "approved") throw new Error("Only an approved device can be assigned for pickup.");
    const candidates = availableExecutives(device);
    if (!candidates.length) throw new Error("No pickup executives are available.");
    const zip = addressZip(donorFor(device)?.address || "");
    const choices = [
      "Select a pickup executive",
      ...candidates.map((item) => {
        const local = addressZip(item.address) === zip;
        return `${item.name} · ${item.locality || "Locality unavailable"}${local ? ` · Local ZIP ${zip}` : ` · ZIP ${addressZip(item.address) || "N/A"}`}`;
      }),
    ];
    openForm(
      "Assign pickup executive",
      "PICKUP ASSIGNMENT",
      field("executiveName", "Pickup executive", "select", { choices }),
      "Assign pickup",
      (values) => {
        const choice = String(values.executiveName || "");
        if (choice === "Select a pickup executive") throw new Error("Select a pickup executive before assigning this pickup.");
        const assigned = candidates.find((item) => choice.startsWith(`${item.name} · `));
        if (!assigned) throw new Error("Choose a pickup executive from the list.");
        device.executiveId = assigned.id;
        device.status = "pickup_assigned";
        addEvent(`${assigned.name} was assigned to pick up ${deviceLabel(device)}.`);
        saveState();
        showToast(`${assigned.name} is assigned to pick up this device.`);
      },
      `Executives in the donor's ZIP (${zip || "ZIP unavailable"}) are listed first. A pickup executive must be selected.`,
    );
    return;
  } else if (action === "confirm-ready") {
    if (state.role !== "admin") throw new Error("Only an admin can confirm the interview wipe step.");
    if (device.status !== "picked_up") throw new Error("Only a picked-up device can be marked ready.");
    device.status = "ready";
    addEvent(`${deviceLabel(device)} was wiped and confirmed ready by an admin.`);
    showToast("Device confirmed wiped and marked Ready.");
  } else if (action === "match-student") {
    if (state.role !== "admin") throw new Error("Only an admin can match a student.");
    if (device.status !== "ready") throw new Error("Only a ready device can be matched.");
    const candidates = verifiedStudentsInZip(device);
    if (!candidates.length) throw new Error("No verified student in the donor's ZIP is available for a match.");
    openForm(
      "Match a verified student",
      "LOCAL STUDENT MATCH",
      field("studentName", "Verified student", "select", { choices: ["Select a verified student", ...candidates.map((item) => `${item.name} · ${item.studentId} · ZIP ${addressZip(item.address)}`)] }),
      "Confirm match",
      (values) => {
        if (values.studentName === "Select a verified student") throw new Error("Select a verified student before confirming the match.");
        const studentMatch = candidates.find((item) => values.studentName.startsWith(`${item.name} · `));
        if (!studentMatch) throw new Error("Choose a verified student from the local list.");
        device.status = "matched";
        device.studentId = studentMatch.id;
        studentMatch.deviceId = device.id;
        addEvent(`${deviceLabel(device)} was matched to verified student ${studentMatch.name}.`);
        saveState();
        showToast(`${deviceLabel(device)} matched to ${studentMatch.name}.`);
      },
      "Only verified students with no device and the same ZIP as the donor are eligible.",
    );
    return;
  } else if (action === "assign-volunteer") {
    if (state.role !== "admin") throw new Error("Only an admin can assign a delivery volunteer.");
    if (device.status !== "matched") throw new Error("Only a matched device can be assigned for delivery.");
    const student = studentFor(device);
    const studentZip = addressZip(student?.address || "");
    if (!studentZip) throw new Error("The matched student has no ZIP code. Try again after correcting the student address.");
    const candidates = approvedVolunteersInZip(device);
    if (!candidates.length) throw new Error(`No approved volunteer has the student's ZIP ${studentZip}. Try again after a matching volunteer joins.`);
    openForm(
      "Assign delivery volunteer",
      "DELIVERY ASSIGNMENT",
      field("volunteerName", "Approved volunteer", "select", { choices: ["Select an approved volunteer", ...candidates.map((item) => `${item.name} · Same ZIP ${studentZip}`)] }),
      "Assign volunteer",
      (values) => {
        if (values.volunteerName === "Select an approved volunteer") throw new Error("Select an approved volunteer before assigning this delivery. Please try again.");
        const assigned = candidates.find((item) => values.volunteerName.startsWith(item.name));
        if (!assigned) throw new Error("That volunteer is unavailable. Please try again.");
        if (addressZip(assigned.address) !== studentZip) throw new Error(`ZIP mismatch: the volunteer must be in ${studentZip}. Choose a matching volunteer and try again.`);
        device.volunteerId = assigned.id;
        addEvent(`${assigned.name} was assigned to deliver ${deviceLabel(device)} to ${student.name}.`);
        saveState();
        showToast(`${assigned.name} is assigned to deliver this device in ZIP ${studentZip}.`);
      },
      `Only approved volunteers in the matched student's ZIP (${studentZip}) are shown. A delivery volunteer must be selected.`,
    );
    return;
  } else if (action === "mark-delivered") {
    if (state.role !== "volunteer") throw new Error("Only a volunteer can mark a device delivered.");
    if (device.status !== "matched" || device.volunteerId !== previewVolunteer()?.id) throw new Error("This delivery is not assigned to your volunteer profile.");
    device.status = "delivered";
    addEvent(`${previewVolunteer()?.name || "A volunteer"} delivered ${deviceLabel(device)}.`);
    showToast("Delivery confirmed.");
  } else if (action === "mark-picked-up") {
    if (state.role !== "executive") throw new Error("Only a pickup executive can confirm a pickup.");
    const executive = executiveFor(device);
    if (device.status !== "pickup_assigned" || !executive || executive.id !== previewExecutive()?.id) throw new Error("This pickup is not assigned to your executive profile.");
    device.status = "picked_up";
    addEvent(`${executive.name} picked up ${deviceLabel(device)}.`);
    showToast("Pickup confirmed.");
  } else {
    throw new Error(`Unknown action: ${action}`);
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
    else if (action === "register") {
      if (state.role === "volunteer") openVolunteerJoinForm();
      else openRegistration();
    }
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

document.addEventListener("DOMContentLoaded", () => {
  render();
});
