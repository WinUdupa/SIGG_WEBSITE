// events.js

const eventsStatus = document.getElementById("eventsStatus");
const adminEventSection = document.getElementById("adminEventSection");
const eventsList = document.getElementById("eventsList");
const eventForm = document.getElementById("eventForm");

// Logged-in member
const memberId = localStorage.getItem("loggedInMember");

if (!memberId) {
  window.location.href = "login.html";
}

const isAdmin = memberId === "SIG001"; // admin ID

if (isAdmin) {
  adminEventSection.style.display = "block";
} else {
  adminEventSection.style.display = "none";
}

// ------------------
// Admin: Create event
// ------------------
if (eventForm) {
  eventForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    eventsStatus.textContent = "";
    eventsStatus.className = "status";

    const title = document.getElementById("eventTitle").value.trim();
    const description = document
      .getElementById("eventDescription")
      .value.trim();
    const date = document.getElementById("eventDate").value; // yyyy-mm-dd
    const fee = parseFloat(document.getElementById("eventFee").value || "0");

    if (!title || !description || !date) {
      eventsStatus.textContent = "Please fill all event details.";
      eventsStatus.classList.add("error");
      return;
    }

    try {
      eventsStatus.textContent = "Creating event...";
      await db.collection("events").add({
        title,
        description,
        date, // store as string for now
        fee,
        createdBy: memberId,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      eventsStatus.textContent = "Event created successfully!";
      eventsStatus.classList.add("success");
      eventForm.reset();
    } catch (err) {
      console.error("Error creating event:", err);
      eventsStatus.textContent = "Error creating event.";
      eventsStatus.classList.add("error");
    }
  });
}

// ------------------
// Load events + registrations
// ------------------

function loadEvents() {
  db.collection("events")
    .orderBy("createdAt", "desc")
    .onSnapshot(async (snapshot) => {
      eventsList.innerHTML = "";

      if (snapshot.empty) {
        eventsList.innerHTML =
          "<p style='font-size:0.9rem;color:#6b7280;'>No events yet.</p>";
        return;
      }

      snapshot.forEach(async (doc) => {
        const data = doc.data();
        const eventId = doc.id;

        const card = document.createElement("div");
        card.className = "card";

        const titleEl = document.createElement("h3");
        titleEl.textContent = data.title || "Untitled Event";

        const dateEl = document.createElement("p");
        dateEl.style.fontSize = "0.85rem";
        dateEl.textContent = `Date: ${data.date || "TBA"}`;

        const feeEl = document.createElement("p");
        feeEl.style.fontSize = "0.85rem";
        feeEl.textContent = `Registration Fee: ₹${data.fee ?? 0}`;

        const descEl = document.createElement("p");
        descEl.style.fontSize = "0.9rem";
        descEl.style.marginTop = "4px";
        descEl.textContent = data.description || "";

        card.appendChild(titleEl);
        card.appendChild(dateEl);
        card.appendChild(feeEl);
        card.appendChild(descEl);

        // Registration section (for everyone)
        const regSection = document.createElement("div");
        regSection.style.marginTop = "8px";

        const regBtn = document.createElement("button");
        regBtn.className = "btn";
        regBtn.style.padding = "6px 12px";
        regBtn.style.fontSize = "0.85rem";
        regBtn.textContent = "Register";

        const regInfo = document.createElement("span");
        regInfo.style.marginLeft = "8px";
        regInfo.style.fontSize = "0.8rem";
        regInfo.style.color = "#6b7280";

        regSection.appendChild(regBtn);
        regSection.appendChild(regInfo);

        card.appendChild(regSection);

        // Admin-only registration stats
        const adminInfoDiv = document.createElement("div");
        adminInfoDiv.style.marginTop = "8px";
        adminInfoDiv.style.fontSize = "0.8rem";
        adminInfoDiv.style.color = "#374151";

        if (isAdmin) {
          const adminHeader = document.createElement("strong");
          adminHeader.textContent = "Registrations:";
          adminInfoDiv.appendChild(adminHeader);

          const adminList = document.createElement("ul");
          adminList.style.marginTop = "4px";
          adminList.style.marginLeft = "16px";
          adminInfoDiv.appendChild(adminList);

          card.appendChild(adminInfoDiv);

          // Load registrations for this event (for admin)
          db.collection("eventRegistrations")
            .where("eventId", "==", eventId)
            .onSnapshot((regSnap) => {
              adminList.innerHTML = "";
              if (regSnap.empty) {
                adminHeader.textContent = "Registrations: 0";
              } else {
                adminHeader.textContent = `Registrations: ${regSnap.size}`;
                regSnap.forEach((regDoc) => {
                  const regData = regDoc.data();
                  const li = document.createElement("li");
                  li.textContent = regData.memberId;
                  adminList.appendChild(li);
                });
              }
            });
        }

        // Check if current user already registered for this event
        db.collection("eventRegistrations")
          .where("eventId", "==", eventId)
          .where("memberId", "==", memberId)
          .get()
          .then((regSnap) => {
            if (!regSnap.empty) {
              regBtn.textContent = "Registered";
              regBtn.disabled = true;
              regInfo.textContent = "You are registered for this event.";
            }
          });

        // Click register -> simulate payment + save registration
        regBtn.addEventListener("click", async () => {
          const confirmReg = confirm(
            `Pay ₹${data.fee ?? 0} and register for "${data.title}"? (Demo only, no real payment.)`
          );
          if (!confirmReg) return;

          regBtn.disabled = true;
          regInfo.textContent = "Processing registration...";

          try {
            await db.collection("eventRegistrations").add({
              eventId,
              memberId,
              paid: true, // assume paid
              registeredAt: firebase.firestore.FieldValue.serverTimestamp()
            });

            regBtn.textContent = "Registered";
            regInfo.textContent = "You are registered for this event.";
          } catch (err) {
            console.error("Error registering:", err);
            regInfo.textContent = "Error while registering.";
            regBtn.disabled = false;
          }
        });

        eventsList.appendChild(card);
      });
    });
}

loadEvents();
