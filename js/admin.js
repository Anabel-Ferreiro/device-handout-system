// Owner: Nishanth

"use strict";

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
      <td>${canVerify ? `<button class="button button-secondary button-small" data-action="verify-student" data-id="${student.id}">Verify student</button>` : device ? statusBadge(device.status) : `<span class="helper-text">${student.verified ? "Eligible for local match" : "Needs verification"}</span>`}</td>
    </tr>`;
  }).join("") : `<tr><td colspan="5"><div class="empty-state"><strong>No matching students</strong>Add a student record to get started.</div></td></tr>`;
  const displayedRows = state.role === "student" ? students.map((student) => {
    const device = state.devices.find((item) => item.id === student.deviceId);
    return `<tr><td><span class="primary-cell">${escapeHtml(student.name)}<span class="secondary-cell">${escapeHtml(student.address)}</span></span></td><td><span class="primary-cell">${escapeHtml(student.studentId)}</span></td><td>${statusBadge(student.verified ? "verified" : "unverified")}</td><td>${device ? `<span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${statusLabel(device.status)}</span></span>` : `<span class="helper-text">No device yet</span>`}</td><td>${device ? statusBadge(device.status) : `<span class="helper-text">Waiting for a local match</span>`}</td></tr>`;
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
    const linkedDevices = !isDonor ? state.devices.filter((device) => device.volunteerId === person.id) : [];
    const summary = isDonor
      ? `${donatedCount} ${donatedCount === 1 ? "device" : "devices"} donated`
      : `${linkedDevices.length} ${linkedDevices.length === 1 ? "device record" : "device records"}`;
    return `<tr><td><span class="primary-cell">${escapeHtml(person.name)}<span class="secondary-cell">${escapeHtml(person.address)}</span></span></td><td>${escapeHtml(person.phone)}<span class="secondary-cell">${escapeHtml(person.email || "No email on file")}</span></td><td><span class="location-note">⌖ ${escapeHtml(addressZip(person.address) || "ZIP not provided")}</span></td><td><span class="primary-cell">${summary}</span></td></tr>`;
  }).join("") : `<tr><td colspan="4"><div class="empty-state"><strong>No matching ${role.toLowerCase()}s</strong>${role} records will appear here when they join the community.</div></td></tr>`;
  const actions = isDonor
    ? `${state.role === "admin" ? `<button class="button button-secondary" data-action="find-donor">Find returning donor</button><button class="button button-primary" data-action="new-donor"><span aria-hidden="true">＋</span> Add a donor</button>` : ""}`
    : state.role === "admin" ? `<button class="button button-primary" data-action="new-volunteer"><span aria-hidden="true">＋</span> Add a volunteer</button>` : "";
  const pendingVolunteerRequests = state.role === "admin" && !isDonor
    ? filtered(
      state.registrations.filter((registration) => registration.role === "volunteer" && registration.status === "pending"),
      (registration) => [registration.name, registration.age, registration.phone, registration.locality, registration.address],
    )
    : [];
  const volunteerRequestRows = pendingVolunteerRequests.length ? pendingVolunteerRequests.map((registration) => `
    <div class="activity-item">
      <span class="activity-marker" aria-hidden="true">♧</span>
      <div class="activity-copy">
        <p><strong>${escapeHtml(registration.name)}</strong> · age ${escapeHtml(registration.age ?? "Age not provided")} · ${escapeHtml(registration.phone)}</p>
        <div class="activity-time">${escapeHtml(registration.locality || "Locality not provided")} · ${escapeHtml(registration.address)} · ${registration.idVerificationAgreed ? "ID verification consent received" : "Consent not recorded"}</div>
      </div>
      <div class="table-action">
        <button class="button button-primary button-small" data-action="approve-registration" data-id="${registration.id}">Approve</button>
        <button class="button button-danger button-small" data-action="reject-registration" data-id="${registration.id}">Reject</button>
      </div>
    </div>`).join("") : `<div class="empty-state">No volunteer requests are waiting for review.</div>`;
  const volunteerRequestsSection = state.role === "admin" && !isDonor
    ? `<section class="panel section-spacer"><div class="panel-header"><div><h2 class="panel-title">Volunteer requests</h2><p class="panel-subtitle">Review age, contact details, locality, and ID verification consent.</p></div><span class="badge badge-pending">${pendingVolunteerRequests.length} pending</span></div><div class="activity-list">${volunteerRequestRows}</div></section>`
    : "";
  return `<div class="page-heading"><div><p class="heading-kicker">The people behind the mission</p><h1>${role}s</h1><p class="heading-description">${isDonor ? "Connect donations with the neighbors who need them." : "Local volunteers help devices make the final trip to a student."}</p></div><div class="heading-actions">${actions}</div></div>${roleNotice()}
  ${isDonor && state.role === "donor" ? `<div class="status-callout"><span aria-hidden="true">♡</span><span><strong>Your existing donor profile:</strong> this view shows your contact information and your own donation history.</span></div>` : isDonor ? `<div class="status-callout"><span aria-hidden="true">♡</span><span><strong>Returning donors:</strong> find an existing profile by phone or email before creating a new record.</span></div>` : `<div class="status-callout"><span aria-hidden="true">⌖</span><span><strong>Pickup assignments:</strong> approved devices are assigned to pickup executives who share the donor’s ZIP code.</span></div>`}
  ${scopedPeople.length > 1 || state.role === "admin" ? `<div class="toolbar"><label class="search-box"><span aria-hidden="true">⌕</span><input type="search" id="search-input" placeholder="Search ${role.toLowerCase()}s…" value="${escapeHtml(searchTerm)}" aria-label="Search ${role.toLowerCase()}s" /></label><span class="helper-text">${people.length} of ${scopedPeople.length} ${role.toLowerCase()}s</span></div>` : ""}
  <section class="panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>${role.toUpperCase()} / ADDRESS</th><th>CONTACT</th><th>LOCAL AREA</th><th>COMMUNITY IMPACT</th></tr></thead><tbody>${rows}</tbody></table></div></section>
  ${volunteerRequestsSection}`;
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
