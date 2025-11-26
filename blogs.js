// blogs.js

const blogsStatus = document.getElementById("blogsStatus");
const blogsList = document.getElementById("blogsList");

const blogForm = document.getElementById("blogForm");
const blogTitleInput = document.getElementById("blogTitle");
const blogContentInput = document.getElementById("blogContent");
const editorTitleHeading = document.getElementById("editorTitleHeading");
const cancelEditBtn = document.getElementById("cancelEditBtn");

// Logged-in member
const memberId = localStorage.getItem("loggedInMember");
if (!memberId) {
  window.location.href = "login.html";
}

const isAdmin = memberId === "SIG001";

let currentBlogId = null;       // null => creating new blog
let currentBlogStatus = null;   // hold status when editing
let memberName = "";            // will fetch from members collection

// ---------- Helpers ----------

function setStatus(msg, type = "") {
  blogsStatus.textContent = msg || "";
  blogsStatus.className = "status";
  if (type) blogsStatus.classList.add(type); // "success" or "error"
}

function formatTimestamp(ts) {
  if (!ts) return "Unknown time";
  try {
    const date = ts.toDate ? ts.toDate() : new Date(ts);
    return date.toLocaleString();
  } catch (e) {
    return "Unknown time";
  }
}

function resetEditor() {
  currentBlogId = null;
  currentBlogStatus = null;
  blogForm.reset();
  editorTitleHeading.textContent = "Write a New Blog";
  cancelEditBtn.style.display = "none";
}

// ---------- Load member name ----------

(async () => {
  try {
    const doc = await db.collection("members").doc(memberId).get();
    if (doc.exists) {
      const data = doc.data();
      memberName = data.name || memberId;
    } else {
      memberName = memberId;
    }
  } catch (err) {
    console.error("Error loading member info for blogs:", err);
    memberName = memberId;
  }

  // After we know who we are, subscribe to blogs
  subscribeToBlogs();
})();

// ---------- Handle blog form submit (create/edit) ----------

blogForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  setStatus("");

  const title = blogTitleInput.value.trim();
  const content = blogContentInput.value.trim();

  if (!title || !content) {
    setStatus("Please fill in both title and content.", "error");
    return;
  }

  try {
    if (!currentBlogId) {
      // Create new blog
      setStatus("Publishing blog...", "");

      const status = isAdmin ? "approved" : "pending";

      await db.collection("blogs").add({
        title,
        content,
        authorId: memberId,
        authorName: memberName,
        status, // pending / approved / rejected
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      setStatus("Blog submitted successfully!", "success");
      resetEditor();
    } else {
      // Update existing blog
      setStatus("Updating blog...", "");

      let newStatus = currentBlogStatus || "pending";
      if (!isAdmin) {
        // If a normal member edits, send again for approval
        newStatus = "pending";
      }

      await db.collection("blogs").doc(currentBlogId).update({
        title,
        content,
        status: newStatus,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });

      setStatus("Blog updated successfully!", "success");
      resetEditor();
    }
  } catch (err) {
    console.error("Error saving blog:", err);
    setStatus("Error saving blog. Check console.", "error");
  }
});

// Cancel edit button
cancelEditBtn.addEventListener("click", () => {
  resetEditor();
});

// ---------- Subscribe to blogs (realtime) ----------

function subscribeToBlogs() {
  db.collection("blogs")
    .orderBy("createdAt", "desc")
    .onSnapshot((snapshot) => {
      blogsList.innerHTML = "";

      if (snapshot.empty) {
        blogsList.innerHTML =
          "<p style='font-size:0.9rem;color:#6b7280;'>No blogs yet.</p>";
        return;
      }

      snapshot.forEach((doc) => {
        const data = doc.data();
        const blogId = doc.id;

        // Visibility rules:
        // - Admin: can see all
        // - Non-admin: see:
        //    - approved blogs from anyone
        //    - their own blogs regardless of status
        const isAuthor = data.authorId === memberId;
        const isApproved = data.status === "approved";

        if (!isAdmin && !isApproved && !isAuthor) {
          // Not allowed to see unapproved blogs of others
          return;
        }

        const card = document.createElement("div");
        card.className = "card";

        // Title
        const titleEl = document.createElement("h3");
        titleEl.textContent = data.title || "Untitled";

        // Meta info: author, time, status
        const metaEl = document.createElement("p");
        metaEl.style.fontSize = "0.8rem";
        metaEl.style.color = "#4b5563";

        const authorName = data.authorName || data.authorId || "Unknown";
        const timeStr = formatTimestamp(data.createdAt);
        let statusStr = data.status || "pending";

        if (!isAdmin && isAuthor && statusStr !== "approved") {
          // For author's own posts, tell them clearly
          if (statusStr === "pending") statusStr = "Pending approval";
          if (statusStr === "rejected") statusStr = "Rejected by admin";
        } else if (isAdmin) {
          statusStr = `Status: ${statusStr}`;
        } else {
          // normal viewer for approved posts: can hide status or show
          statusStr = statusStr === "approved" ? "" : statusStr;
        }

        metaEl.textContent = `By ${authorName} · ${timeStr}${
          statusStr ? " · " + statusStr : ""
        }`;

        // Content preview (simple)
        const contentEl = document.createElement("p");
        contentEl.style.fontSize = "0.9rem";
        contentEl.style.marginTop = "4px";
        contentEl.style.whiteSpace = "pre-wrap";
        contentEl.textContent =
          data.content.length > 300
            ? data.content.slice(0, 300) + "..."
            : data.content;

        card.appendChild(titleEl);
        card.appendChild(metaEl);
        card.appendChild(contentEl);

        // Action buttons row
        const actionsRow = document.createElement("div");
        actionsRow.style.display = "flex";
        actionsRow.style.gap = "8px";
        actionsRow.style.marginTop = "8px";
        actionsRow.style.flexWrap = "wrap";

        const isEditable = isAdmin || isAuthor;

        // Edit button
        if (isEditable) {
          const editBtn = document.createElement("button");
          editBtn.textContent = "Edit";
          editBtn.className = "btn secondary";
          editBtn.style.padding = "4px 10px";
          editBtn.style.fontSize = "0.8rem";

          editBtn.addEventListener("click", () => {
            // Load into editor
            currentBlogId = blogId;
            currentBlogStatus = data.status;
            blogTitleInput.value = data.title || "";
            blogContentInput.value = data.content || "";
            editorTitleHeading.textContent = `Editing: ${data.title || ""}`;
            cancelEditBtn.style.display = "inline-block";
            window.scrollTo({ top: 0, behavior: "smooth" });
          });

          actionsRow.appendChild(editBtn);
        }

        // Delete button (author or admin)
        if (isEditable) {
          const deleteBtn = document.createElement("button");
          deleteBtn.textContent = "Delete";
          deleteBtn.className = "btn secondary";
          deleteBtn.style.padding = "4px 10px";
          deleteBtn.style.fontSize = "0.8rem";

          deleteBtn.addEventListener("click", async () => {
            const confirmDel = confirm(
              "Are you sure you want to delete this blog?"
            );
            if (!confirmDel) return;

            try {
              await db.collection("blogs").doc(blogId).delete();
              setStatus("Blog deleted.", "success");
              if (currentBlogId === blogId) resetEditor();
            } catch (err) {
              console.error("Error deleting blog:", err);
              setStatus("Error deleting blog.", "error");
            }
          });

          actionsRow.appendChild(deleteBtn);
        }

        // Admin approve / reject buttons
        if (isAdmin) {
          if (data.status !== "approved") {
            const approveBtn = document.createElement("button");
            approveBtn.textContent = "Approve";
            approveBtn.className = "btn";
            approveBtn.style.padding = "4px 10px";
            approveBtn.style.fontSize = "0.8rem";

            approveBtn.addEventListener("click", async () => {
              try {
                await db.collection("blogs").doc(blogId).update({
                  status: "approved",
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                setStatus("Blog approved.", "success");
              } catch (err) {
                console.error("Error approving blog:", err);
                setStatus("Error approving blog.", "error");
              }
            });

            actionsRow.appendChild(approveBtn);
          }

          if (data.status !== "rejected") {
            const rejectBtn = document.createElement("button");
            rejectBtn.textContent = "Reject";
            rejectBtn.className = "btn secondary";
            rejectBtn.style.padding = "4px 10px";
            rejectBtn.style.fontSize = "0.8rem";

            rejectBtn.addEventListener("click", async () => {
              try {
                await db.collection("blogs").doc(blogId).update({
                  status: "rejected",
                  updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                });
                setStatus("Blog rejected.", "success");
              } catch (err) {
                console.error("Error rejecting blog:", err);
                setStatus("Error rejecting blog.", "error");
              }
            });

            actionsRow.appendChild(rejectBtn);
          }
        }

        if (actionsRow.children.length > 0) {
          card.appendChild(actionsRow);
        }

        blogsList.appendChild(card);
      });
    });
}
