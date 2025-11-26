// projects.js

console.log("projects.js loaded");

const projectForm = document.getElementById("projectForm");
const projectStatus = document.getElementById("projectStatus");
const projectList = document.getElementById("projectList");

// Handle form submit (add new project)
projectForm.addEventListener("submit", async (e) => {
  e.preventDefault(); // stop default page reload
  console.log("Form submitted");

  projectStatus.textContent = "";
  projectStatus.className = "status";

  const title = document.getElementById("title").value.trim();
  const description = document.getElementById("description").value.trim();
  const github = document.getElementById("github").value.trim();
  const imageUrl = document.getElementById("imageUrl").value.trim();

  if (!title || !description || !github) {
    projectStatus.textContent = "Please fill in all required fields.";
    projectStatus.classList.add("error");
    return;
  }

  try {
    projectStatus.textContent = "Submitting project...";
    console.log("Adding document to Firestore…");

    const docRef = await db.collection("projects").add({
      title: title,
      description: description,
      githubUrl: github,
      imageUrl: imageUrl || null,
      status: "Pending",            // default status
      feedback: "",                 // default empty comment
      submittedBy: localStorage.getItem("loggedInMember"),
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    console.log("Project saved with ID:", docRef.id);

    projectStatus.textContent = "Project submitted successfully!";
    projectStatus.classList.add("success");

    projectForm.reset();
  } catch (err) {
    console.error("Error submitting project:", err);
    projectStatus.textContent = "Error submitting project. Check console.";
    projectStatus.classList.add("error");
  }
});

// Listen to projects in realtime and render list
function subscribeToProjects() {
  // Order newest first – if Firestore asks for index, you can create it
  db.collection("projects")
    .orderBy("createdAt", "desc")
    .onSnapshot((snapshot) => {
      console.log("Projects snapshot updated");
      projectList.innerHTML = ""; // clear existing

      if (snapshot.empty) {
        projectList.innerHTML = "<p style='color:#6b7280;font-size:0.9rem;'>No projects submitted yet.</p>";
        return;
      }

      snapshot.forEach((doc) => {
        const data = doc.data();
        const id = doc.id;

        const card = document.createElement("div");
        card.className = "card";

        // Title + GitHub link row
        const titleRow = document.createElement("div");
        titleRow.style.display = "flex";
        titleRow.style.justifyContent = "space-between";
        titleRow.style.alignItems = "center";
        titleRow.style.gap = "8px";

        const titleEl = document.createElement("h3");
        titleEl.textContent = data.title || "Untitled Project";

        const githubLink = document.createElement("a");
        githubLink.href = data.githubUrl || "#";
        githubLink.textContent = "GitHub";
        githubLink.target = "_blank";
        githubLink.rel = "noopener noreferrer";
        githubLink.className = "btn";
        githubLink.style.padding = "4px 10px";
        githubLink.style.fontSize = "0.8rem";

        titleRow.appendChild(titleEl);
        if (data.githubUrl) {
          titleRow.appendChild(githubLink);
        }

        // Description (small)
        const descEl = document.createElement("p");
        descEl.textContent = data.description || "";
        descEl.style.fontSize = "0.85rem";
        descEl.style.marginTop = "4px";

        // Status + comment controls
        const controls = document.createElement("div");
        controls.style.marginTop = "8px";
        controls.style.display = "flex";
        controls.style.flexDirection = "column";
        controls.style.gap = "6px";

        // Row for dropdown + label
        const statusRow = document.createElement("div");
        statusRow.style.display = "flex";
        statusRow.style.alignItems = "center";
        statusRow.style.gap = "8px";

        const statusLabel = document.createElement("span");
        statusLabel.textContent = "Status:";
        statusLabel.style.fontSize = "0.85rem";

        const statusSelect = document.createElement("select");
        statusSelect.style.padding = "4px 6px";
        statusSelect.style.fontSize = "0.85rem";
        statusSelect.style.borderRadius = "4px";
        statusSelect.style.border = "1px solid #d1d5db";

        const options = ["Pending", "Completed", "Needs improvement"];
        options.forEach((opt) => {
          const optionEl = document.createElement("option");
          optionEl.value = opt;
          optionEl.textContent = opt;
          statusSelect.appendChild(optionEl);
        });

        statusSelect.value = data.status || "Pending";

        statusRow.appendChild(statusLabel);
        statusRow.appendChild(statusSelect);

        // Comment box
        const commentLabel = document.createElement("span");
        commentLabel.textContent = "Comment:";
        commentLabel.style.fontSize = "0.85rem";

        const commentInput = document.createElement("textarea");
        commentInput.rows = 2;
        commentInput.style.width = "100%";
        commentInput.style.fontSize = "0.85rem";
        commentInput.style.padding = "6px 8px";
        commentInput.style.borderRadius = "4px";
        commentInput.style.border = "1px solid #d1d5db";
        commentInput.value = data.feedback || "";

        // Save button + small status text
        const saveRow = document.createElement("div");
        saveRow.style.display = "flex";
        saveRow.style.alignItems = "center";
        saveRow.style.gap = "8px";
        saveRow.style.marginTop = "4px";

        const saveBtn = document.createElement("button");
        saveBtn.textContent = "Save";
        saveBtn.className = "btn";
        saveBtn.style.padding = "4px 10px";
        saveBtn.style.fontSize = "0.8rem";

        const saveStatus = document.createElement("span");
        saveStatus.style.fontSize = "0.8rem";
        saveStatus.style.color = "#6b7280";

        saveBtn.addEventListener("click", async () => {
          saveStatus.textContent = "Saving...";
          try {
            await db.collection("projects").doc(id).update({
              status: statusSelect.value,
              feedback: commentInput.value
            });
            saveStatus.textContent = "Saved ✔";
          } catch (err) {
            console.error("Error updating project:", err);
            saveStatus.textContent = "Error saving";
            saveStatus.style.color = "#b91c1c";
          }
        });

        saveRow.appendChild(saveBtn);
        saveRow.appendChild(saveStatus);

        controls.appendChild(statusRow);
        controls.appendChild(commentLabel);
        controls.appendChild(commentInput);
        controls.appendChild(saveRow);

        // Optional: show image preview if there is an imageUrl
        if (data.imageUrl) {
          const img = document.createElement("img");
          img.src = data.imageUrl;
          img.alt = data.title || "Project image";
          img.style.maxWidth = "100%";
          img.style.marginTop = "8px";
          img.style.borderRadius = "4px";
          img.style.border = "1px solid #e5e7eb";
          card.appendChild(img);
        }

        card.appendChild(titleRow);
        card.appendChild(descEl);
        card.appendChild(controls);

        projectList.appendChild(card);
      });
    });
}

// Start listening immediately
subscribeToProjects();
