// dashboard.js

const statusEl = document.getElementById("dashboardStatus");

const memberNameEl = document.getElementById("memberName");
const memberIdLabelEl = document.getElementById("memberIdLabel");
const memberEmailEl = document.getElementById("memberEmail");
const memberRoleEl = document.getElementById("memberRole");

const contributionsListEl = document.getElementById("contributionsList");
const projectsListEl = document.getElementById("projectsList");
const registeredEventsListEl = document.getElementById("registeredEventsList");

// Get currently logged-in member ID from localStorage
const memberId = localStorage.getItem("loggedInMember");

// If not logged in -> redirect to login
if (!memberId) {
  window.location.href = "login.html";
}

// Set Member ID label immediately
memberIdLabelEl.textContent = memberId;

// Load member profile + contributions + projects + registered events
(async () => {
  try {
    statusEl.textContent = "Loading dashboard...";
    statusEl.className = "status";

    // 1) Load member info from "members" collection
    const memberDoc = await db.collection("members").doc(memberId).get();

    if (!memberDoc.exists) {
      statusEl.textContent = "Member record not found in database.";
      statusEl.classList.add("error");
      return;
    }

    const memberData = memberDoc.data();

    memberNameEl.textContent = memberData.name || memberId;
    memberEmailEl.textContent = memberData.email || "—";
    memberRoleEl.textContent = memberData.role || "—";

    // 2) Contributions list
    contributionsListEl.innerHTML = "";
    const contributions = memberData.contributions || [];

    if (contributions.length === 0) {
      const li = document.createElement("li");
      li.textContent = "No contributions recorded yet.";
      contributionsListEl.appendChild(li);
    } else {
      contributions.forEach((item) => {
        const li = document.createElement("li");
        li.textContent = item;
        contributionsListEl.appendChild(li);
      });
    }

    // 3) Projects uploaded by this member
    const projectsSnap = await db
      .collection("projects")
      .where("submittedBy", "==", memberId)
      .get();

    projectsListEl.innerHTML = "";

    if (projectsSnap.empty) {
      const p = document.createElement("p");
      p.textContent = "You have not submitted any projects yet.";
      p.style.fontSize = "0.9rem";
      p.style.color = "#6b7280";
      projectsListEl.appendChild(p);
    } else {
      projectsSnap.forEach((doc) => {
        const data = doc.data();

        const projCard = document.createElement("div");
        projCard.style.border = "1px solid #e5e7eb";
        projCard.style.borderRadius = "6px";
        projCard.style.padding = "8px 10px";
        projCard.style.marginBottom = "8px";

        const titleRow = document.createElement("div");
        titleRow.style.display = "flex";
        titleRow.style.justifyContent = "space-between";
        titleRow.style.alignItems = "center";
        titleRow.style.gap = "8px";

        const titleEl = document.createElement("strong");
        titleEl.textContent = data.title || "Untitled Project";

        titleRow.appendChild(titleEl);

        if (data.githubUrl) {
          const githubLink = document.createElement("a");
          githubLink.href = data.githubUrl;
          githubLink.textContent = "GitHub";
          githubLink.target = "_blank";
          githubLink.rel = "noopener noreferrer";
          githubLink.style.fontSize = "0.8rem";
          githubLink.style.textDecoration = "none";
          githubLink.style.border = "1px solid #d1d5db";
          githubLink.style.padding = "2px 6px";
          githubLink.style.borderRadius = "4px";
          titleRow.appendChild(githubLink);
        }

        const descEl = document.createElement("p");
        descEl.textContent = data.description || "";
        descEl.style.fontSize = "0.85rem";
        descEl.style.marginTop = "4px";

        const metaEl = document.createElement("p");
        metaEl.style.fontSize = "0.8rem";
        metaEl.style.marginTop = "4px";
        metaEl.style.color = "#4b5563";

        const statusText = data.status || "Pending";
        const feedbackText = data.feedback || "No comments yet.";
        metaEl.textContent = `Status: ${statusText} · Comment: ${feedbackText}`;

        projCard.appendChild(titleRow);
        projCard.appendChild(descEl);
        projCard.appendChild(metaEl);

        // Optional: show image preview
        if (data.imageUrl) {
          const img = document.createElement("img");
          img.src = data.imageUrl;
          img.alt = data.title || "Project image";
          img.style.maxWidth = "100%";
          img.style.marginTop = "6px";
          img.style.borderRadius = "4px";
          img.style.border = "1px solid #e5e7eb";
          projCard.appendChild(img);
        }

        projectsListEl.appendChild(projCard);
      });
    }

    // 4) Load events this member registered for
    const regSnap = await db
      .collection("eventRegistrations")
      .where("memberId", "==", memberId)
      .get();

    registeredEventsListEl.innerHTML = "";

    if (regSnap.empty) {
      const p = document.createElement("p");
      p.textContent = "You have not registered for any events yet.";
      p.style.fontSize = "0.9rem";
      p.style.color = "#6b7280";
      registeredEventsListEl.appendChild(p);
    } else {
      // For each registration -> load event info
      for (const regDoc of regSnap.docs) {
        const regData = regDoc.data();
        const eventId = regData.eventId;

        try {
          const eventDoc = await db.collection("events").doc(eventId).get();
          if (!eventDoc.exists) continue;

          const eventData = eventDoc.data();

          const evCard = document.createElement("div");
          evCard.style.border = "1px solid #e5e7eb";
          evCard.style.borderRadius = "6px";
          evCard.style.padding = "6px 8px";
          evCard.style.marginBottom = "6px";

          const titleEl = document.createElement("strong");
          titleEl.textContent = eventData.title || "Event";

          const metaEl = document.createElement("p");
          metaEl.style.fontSize = "0.8rem";
          metaEl.style.marginTop = "2px";
          metaEl.style.color = "#4b5563";
          metaEl.textContent = `Date: ${eventData.date || "TBA"} · Fee: ₹${
            eventData.fee ?? 0
          }`;

          evCard.appendChild(titleEl);
          evCard.appendChild(metaEl);

          registeredEventsListEl.appendChild(evCard);
        } catch (err) {
          console.error("Error loading event for dashboard:", err);
        }
      }
    }

    statusEl.textContent = "Dashboard loaded.";
    statusEl.classList.add("success");
  } catch (err) {
    console.error("Error loading dashboard:", err);
    statusEl.textContent = "Error loading dashboard. Check console.";
    statusEl.classList.add("error");
  }
})();
