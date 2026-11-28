// Owner: Anabel

"use strict";

function openVolunteerJoinForm() {
  const fields = `
    ${field("name", "Full name")}
    ${field("age", "Age", "number")}
    ${field("phone", "Phone number", "tel", { placeholder: "(555) 555-0123" })}
    ${field("locality", "Locality")}
    ${field("address", "Home address (include 5-digit ZIP)", "text", { full: true, placeholder: "Street, city, state, ZIP" })}
    <div class="field full-width"><label for="field-idVerification"><input id="field-idVerification" name="idVerification" type="checkbox" value="agreed" required style="width: auto; min-height: auto; padding: 0; border: 0; background: transparent; vertical-align: middle; margin-right: 6px;" />I agree to an ID verification (simulated) *</label></div>
  `;
  openForm(
    "Join the team",
    "VOLUNTEER APPLICATION",
    fields,
    "Submit request",
    (values) => {
      const name = String(values.name || "").trim();
      const age = Number(values.age);
      const phone = String(values.phone || "").trim();
      const locality = String(values.locality || "").trim();
      const address = String(values.address || "").trim();
      const missing = [
        ["Full name", name],
        ["Age", values.age],
        ["Phone number", phone],
        ["Locality", locality],
        ["Home address", address],
      ].filter(([, value]) => !String(value || "").trim()).map(([label]) => label);
      if (missing.length) throw new Error(`Please complete all required fields: ${missing.join(", ")}.`);
      if (!Number.isInteger(age) || age < 18) throw new Error("Volunteers must be at least 18 years old.");
      if (!addressZip(address)) throw new Error("Enter a home address that includes a 5-digit ZIP code.");
      if (values.idVerification !== "agreed") throw new Error("Agree to the simulated ID verification to submit your request.");

      const normalizedPhone = phone.replace(/\D/g, "");
      const duplicate = state.registrations.some((registration) =>
        registration.role === "volunteer" &&
        registration.status === "pending" &&
        registration.phone.replace(/\D/g, "") === normalizedPhone
      );
      if (duplicate) throw new Error("A volunteer request with this phone number is already pending.");

      const request = {
        id: nextId(),
        role: "volunteer",
        name,
        age,
        phone,
        locality,
        address,
        email: null,
        idVerificationAgreed: true,
        status: "pending",
        createdAt: Date.now(),
      };
      state.registrations.push(request);
      state.volunteerRegistrationId = request.id;
      addEvent(`${name} requested to join as a volunteer.`);
      saveState();
      showToast("Volunteer request submitted. Check the Volunteer preview for its status.");
    },
    "All fields are required. Volunteers must be at least 18 and include a 5-digit ZIP code.",
  );
}

document.addEventListener("change", (event) => {
  if (event.target.name !== "role" || event.target.value !== "Volunteer" || !formDialog.open) return;
  formDialog.close();
  openVolunteerJoinForm();
});

function renderVolunteerOverview() {
  const volunteer = previewVolunteer();
  const devices = volunteer ? state.devices.filter((device) => device.volunteerId === volunteer.id) : [];
  const request = state.registrations.find((registration) =>
    registration.id === state.volunteerRegistrationId && registration.role === "volunteer"
  );
  const pickedUp = devices.filter((device) => device.status === "picked_up").length;
  const rows = devices.length ? devices.map((device) => {
    const executive = executiveFor(device);
    return `<tr><td><span class="primary-cell">${escapeHtml(deviceLabel(device))}</span></td><td>${statusBadge(device.status)}</td><td>${escapeHtml(executive?.name || "—")}</td></tr>`;
  }).join("") : `<tr><td colspan="3"><div class="empty-state">Device activity linked to your profile will appear here.</div></td></tr>`;
  return `<div class="page-heading"><div><p class="heading-kicker">Volunteer profile</p><h1>${volunteer ? `Welcome, ${escapeHtml(volunteer.name)}.` : "Volunteer overview"}</h1><p class="heading-description">Review device records associated with your profile.</p></div><div class="heading-actions"><button class="button button-primary" data-page-link="devices">View my devices <span aria-hidden="true">→</span></button></div></div>
    ${roleNotice()}
    ${request ? `<section class="panel"><div class="panel-header"><div><h2 class="panel-title">Volunteer request status</h2><p class="panel-subtitle">${escapeHtml(request.name)} · submitted for review</p></div>${statusBadge(request.status)}</div></section>` : ""}
    <div class="metric-grid">
      <article class="metric-card"><div class="metric-top"><span>Associated devices</span><span class="metric-icon gold" aria-hidden="true">▣</span></div><div class="metric-value">${devices.length}</div><div class="metric-note">Device records linked to your profile</div></article>
      <article class="metric-card"><div class="metric-top"><span>Picked up</span><span class="metric-icon" aria-hidden="true">✓</span></div><div class="metric-value">${pickedUp}</div><div class="metric-note">Recorded pickups for these devices</div></article>
    </div>
    <section class="panel"><div class="panel-header"><div><h2 class="panel-title">Device activity</h2><p class="panel-subtitle">Current status and pickup executive.</p></div></div><div class="table-scroll"><table class="data-table"><thead><tr><th>DEVICE</th><th>STATUS</th><th>PICKUP EXECUTIVE</th></tr></thead><tbody>${rows}</tbody></table></div></section>`;
}
