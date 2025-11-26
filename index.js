// index.js

const welcomeName = document.getElementById("welcomeName");
const welcomeEmail = document.getElementById("welcomeEmail");
const logoutBtn = document.getElementById("logoutBtn");

const memberId = localStorage.getItem("loggedInMember");

// If not logged in → redirect
if (!memberId) {
  window.location.href = "login.html";
}

(async () => {
  try {
    const doc = await db.collection("members").doc(memberId).get();

    if (doc.exists) {
      const data = doc.data();
      welcomeName.textContent = data.name || memberId;
      welcomeEmail.textContent = `${memberId} · ${data.role}`;
    }
  } catch (err) {
    console.error("Error loading member:", err);
  }
})();

logoutBtn.addEventListener("click", () => {
  localStorage.removeItem("loggedInMember");
  window.location.href = "login.html";
});
