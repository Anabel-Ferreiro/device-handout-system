// Owner: Cole

"use strict";

let signedInDonorId = null;
const defaultPreviewDonor = window.previewDonor;
window.previewDonor = function previewSignedInDonor() {
  if (state.role === "donor" && signedInDonorId !== null) {
    const donor = state.donors.find((item) => item.id === signedInDonorId);
    if (donor) return donor;
  }
  return defaultPreviewDonor();
};

function renderDonorOverview() {
  const donor = previewDonor();
  const donations = donor ? state.devices.filter((device) => device.donorId === donor.id).sort((a, b) => b.createdAt - a.createdAt) : [];
  const inReview = donations.filter((device) => device.status === "pending").length;
  const inProgress = donations.filter((device) => ["approved", "pickup_assigned"].includes(device.status)).length;
  const pickedUp = donations.filter((device) => device.status === "picked_up").length;
  const rows = donations.length ? donations.map((device) => `<tr>
    <td><span class="primary-cell">${escapeHtml(deviceLabel(device))}<span class="secondary-cell">${escapeHtml(device.condition)} condition</span></span></td>
    <td>${statusBadge(device.status)}</td>
    <td>${device.status === "picked_up" ? "Device picked up" : device.status === "rejected" ? "Contact us if you have questions" : "We’ll update you as your donation progresses."}</td>
  </tr>`).join("") : `<tr><td colspan="3"><div class="empty-state"><strong>No donations on your profile yet</strong>Use the button above to donate a device.</div></td></tr>`;
  return `<div class="page-heading"><div><p class="heading-kicker">Your community contributions</p><h1>${donor ? `Welcome, ${escapeHtml(donor.name)}.` : "Donor overview"}</h1><p class="heading-description">Follow the progress of devices you’ve donated.</p>${donor ? `<p class="heading-description">Your donor ID: ${escapeHtml(donor.id)}<br>Use this ID with your email to donate again.</p>` : ""}</div><div class="heading-actions"><button class="button button-secondary" data-action="find-donor">Returning donor sign in</button><button class="button button-primary" data-action="new-device"><span aria-hidden="true">＋</span> Donate a device</button></div></div>
    ${roleNotice()}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Your donations</span><span class="metric-icon" aria-hidden="true">▣</span></div><div class="metric-value">${donations.length}</div><div class="metric-note">Devices on your donor profile</div></article>
      <article class="metric-card"><div class="metric-top"><span>In review</span><span class="metric-icon gold" aria-hidden="true">◷</span></div><div class="metric-value">${inReview}</div><div class="metric-note">Waiting for admin review</div></article>
      <article class="metric-card"><div class="metric-top"><span>In progress</span><span class="metric-icon" aria-hidden="true">↗</span></div><div class="metric-value">${inProgress}</div><div class="metric-note">Approved or assigned for pickup</div></article>
      <article class="metric-card"><div class="metric-top"><span>Picked up</span><span class="metric-icon gold" aria-hidden="true">♡</span></div><div class="metric-value">${pickedUp}</div><div class="metric-note">Your impact in the community</div></article>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">My donations</h2><p class="panel-subtitle">Track each device from review to pickup.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>STATUS</th><th>UPDATE</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}

function findReturningDonor() {
  openForm(
    "Welcome back",
    "RETURNING DONOR",
    `${field("email", "Email address", "email", { full: true, placeholder: "you@example.org" })}
    ${field("donorId", "Donor ID", "number", { min: 1, step: 1, placeholder: "e.g. 1" })}`,
    "Sign in",
    (values) => {
      const email = String(values.email).trim().toLocaleLowerCase();
      const donorId = Number(values.donorId);
      const donor = state.donors.find((item) =>
        item.id === donorId && item.email?.toLocaleLowerCase() === email
      );
      if (!donor) throw new Error("We couldn't match that email and donor ID to a profile.");
      signedInDonorId = donor.id;
      showToast(`Welcome back, ${donor.name}. You're signed in.`);
      if (state.role !== "donor") window.setTimeout(() => openNewDevice(), 0);
    },
    "Enter your registered email and numeric donor ID. Ask an admin if you don't know your ID; no password is used.",
  );
}

function openDonorRegistration() {
  const form = document.getElementById("record-form");
  const dialog = document.getElementById("form-dialog");
  const fields = document.getElementById("form-fields");
  const title = document.getElementById("dialog-title");
  const eyebrow = document.getElementById("dialog-eyebrow");
  const note = document.getElementById("form-note");
  const submit = document.getElementById("form-submit");
  let donorName = "";
  let step = 1;

  function renderStep() {
    title.textContent = "Donor registration";
    eyebrow.textContent = `STEP ${step} OF 2 · ${step === 1 ? "PERSONAL DETAILS" : "CONTACT DETAILS"}`;
    note.textContent = step === 1
      ? "Start with your name. Your contact details are collected on the next step."
      : "We need your phone, email, and address to coordinate donation pickups.";
    submit.innerHTML = `${step === 1 ? "Continue" : "Submit registration"} <span aria-hidden="true">→</span>`;
    fields.innerHTML = step === 1
      ? field("donorName", "Full name")
      : `${field("donorPhone", "Phone number", "tel", { placeholder: "(555) 555-0123" })}
        ${field("donorEmail", "Email address", "email", { full: true })}
        ${field("donorAddress", "Street address", "text", { full: true, placeholder: "Street, city, state" })}
        ${field("donorZip", "5-digit ZIP code", "text", { placeholder: "97205", maxLength: 5 })}
        <div class="field full-width"><button class="button button-quiet" id="donor-registration-back" type="button">← Back</button></div>`;

    if (step === 2) {
      document.getElementById("field-donorPhone").addEventListener("input", (event) => {
        event.currentTarget.setCustomValidity("");
      });
      const zipInput = document.getElementById("field-donorZip");
      zipInput.inputMode = "numeric";
      zipInput.pattern = "[0-9]{5}";
      zipInput.title = "Enter a 5-digit ZIP code.";
      document.getElementById("donor-registration-back").addEventListener("click", () => {
        step = 1;
        renderStep();
      });
    }
  }

  renderStep();
  form.onsubmit = (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;

    const values = Object.fromEntries(new FormData(form).entries());
    if (step === 1) {
      donorName = String(values.donorName).trim();
      step = 2;
      renderStep();
      return;
    }

    const phone = String(values.donorPhone).trim();
    const phoneDigits = phone.replace(/\D/g, "");
    const email = String(values.donorEmail).trim().toLocaleLowerCase();
    const streetAddress = String(values.donorAddress).trim();
    const zip = String(values.donorZip).trim();

    if (!/^(?:\d{10}|1\d{10})$/.test(phoneDigits)) {
      document.getElementById("field-donorPhone").setCustomValidity("Enter a valid 10-digit phone number.");
      document.getElementById("field-donorPhone").reportValidity();
      return;
    }
    if (!/^\d{5}$/.test(zip)) {
      document.getElementById("field-donorZip").setCustomValidity("Enter a 5-digit ZIP code.");
      document.getElementById("field-donorZip").reportValidity();
      return;
    }

    const address = `${streetAddress}, ${zip}`;
    const returningDonor = state.donors.find((donor) =>
      donor.phone.replace(/\D/g, "") === phoneDigits ||
      donor.email?.toLocaleLowerCase() === email
    );
    if (returningDonor) {
      dialog.close();
      showToast(`Welcome back, ${returningDonor.name}. Your existing donor profile is already on file.`);
      return;
    }

    const duplicatePending = state.registrations.some((registration) =>
      registration.status === "pending" &&
      registration.role === "donor" &&
      (registration.email?.toLocaleLowerCase() === email ||
        registration.phone.replace(/\D/g, "") === phoneDigits)
    );
    if (duplicatePending) {
      showToast("A registration with that contact information is already waiting for admin review.", true);
      return;
    }

    state.registrations.push({
      id: nextId(),
      role: "donor",
      name: donorName,
      phone,
      email,
      address,
      studentId: "",
      status: "pending",
      createdAt: Date.now(),
    });
    addEvent(`${donorName} registered as a donor; admin review is required.`);
    saveState();
    dialog.close();
    render();
    showToast("Registration submitted. An admin must approve it before the profile is activated.");
  };
}

const openStandardRegistration = window.openRegistration;
window.openRegistration = function openRegistrationForDonors() {
  openStandardRegistration();
  const roleField = document.getElementById("field-role");
  if (!roleField) return;

  roleField.addEventListener("change", () => {
    if (roleField.value.toLocaleLowerCase() === "donor") openDonorRegistration();
  });
};

function openDonorDeviceForm() {
  const signedInDonor = signedInDonorId === null
    ? null
    : state.donors.find((item) => item.id === signedInDonorId) || null;
  const fields = `
    ${signedInDonor ? "" : field("donorLookup", "Your existing phone number or email", "text", { full: true, placeholder: "Enter contact details on your donor profile" })}
    <div class="field full-width"><div class="helper-text">Device details</div></div>
    ${field("make", "Device make", "text", { placeholder: "e.g. Lenovo" })}
    ${field("model", "Model", "text", { placeholder: "e.g. ThinkPad T14" })}
    ${field("condition", "Condition", "select", { choices: ["Excellent", "Very good", "Good", "Fair"] })}
    ${field("value", "Estimated value ($)", "number", { min: 0, step: "0.01" })}
  `;

  openForm("Donate a device", "COMMUNITY DONATION", fields, "Submit for review", (values) => {
    const lookup = String(values.donorLookup || "").trim().toLocaleLowerCase();
    const donor = signedInDonor || state.donors.find((item) =>
      item.phone.toLocaleLowerCase() === lookup ||
      item.phone.replace(/\D/g, "") === lookup.replace(/\D/g, "") ||
      item.email?.toLocaleLowerCase() === lookup
    );
    if (!donor) {
      throw new Error("No existing donor profile matches that phone number or email. Ask an admin to add your profile; this submission won't create a duplicate.");
    }

    const model = String(values.model).trim();
    if (!model) throw new Error("Enter the device model before submitting.");

    const value = Number(values.value);
    if (!Number.isFinite(value) || value < 0) {
      throw new Error("Estimated value must be zero or greater.");
    }

    const device = {
      id: nextId(),
      donorId: donor.id,
      make: String(values.make).trim(),
      model,
      condition: values.condition,
      value,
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
  }, signedInDonor
    ? "Your signed-in donor profile will be used. New submissions start as Pending and require admin review."
    : "New submissions start as Pending and require admin review.");
}

const openStandardNewDevice = window.openNewDevice;
window.openNewDevice = function openNewDeviceForDonors() {
  if (state.role === "donor") {
    openDonorDeviceForm();
    return;
  }
  openStandardNewDevice();
};
