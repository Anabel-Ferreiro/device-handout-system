# Device Handout System (Case 18)

ISM 3113 – Systems Analysis and Design · Final Project · Fall 2026
Team: Anabel Ferreiro Perez, Nishanth Baddigam, Cole Perullo

## Purpose
A browser-based demonstration of the Device Handout System. It collects devices from willing donors so they can reach underprivileged children who need them for online learning.

## Features
- **Donor:** two-step registration (personal details, then contact details), device donation, donation status tracking, returning-donor sign-in
- **Admin:** verify devices (approve/reject), assign a pickup executive, approve or reject volunteer requests
- **Pickup Executive:** view assigned pickups with the donor's address and confirm pickup
- **Volunteer:** submit a join-team request, see its status, and mark assigned deliveries as delivered
- **Post-pickup (interview requirements):** admin confirms the device wipe, matches the device to a verified student in the donor's ZIP, and assigns a volunteer to deliver it
- **Student:** view their matched device

Device status flow: Pending → Approved → Pickup assigned → Picked up → Ready → Matched → Delivered (or Rejected)

## How to try it
1. Open the live site (link below).
2. Use the role menu in the top bar to switch between Admin, Donor, Pickup Executive, Volunteer, and Student.
3. Sample donors, devices, pickup executives, volunteers, and students are preloaded.
4. Sample returning donor: olivia@example.org / donor ID 1
5. To reset the sample data, clear this site's local storage in your browser.

## Data and simulations
- Records are stored in this browser with localStorage.
- Sign-in is a role-selection simulation; there are no passwords or real accounts.
- Notifications are shown on screen only; no email or SMS is sent.
- The volunteer ID check is a checkbox; no ID data is collected.

## Limitations
This static GitHub Pages site has no shared multi-user storage, production authentication, or real notifications. Data entered in one browser does not appear on another device.

## Credit
Visual design and interaction patterns are adapted from the paired group's "Kindred" prototype (Group 1 / Group 16), used as the design reference for this project.

## Links
- Live site: https://anabel-ferreiro.github.io/device-handout-system/
- Source: https://github.com/Anabel-Ferreiro/device-handout-system
