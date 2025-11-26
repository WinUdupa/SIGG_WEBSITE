// login.js

const loginForm = document.getElementById("loginForm");
const loginStatus = document.getElementById("loginStatus");

loginForm.addEventListener("submit", async (e) => {
  e.preventDefault();

  loginStatus.textContent = "";
  loginStatus.className = "status";

  const memberId = document.getElementById("memberId").value.trim();
  const password = document.getElementById("memberPassword").value.trim();

  if (!memberId || !password) {
    loginStatus.textContent = "Enter both Member ID and Password.";
    loginStatus.classList.add("error");
    return;
  }

  try {
    const doc = await db.collection("members").doc(memberId).get();

    if (!doc.exists) {
      loginStatus.textContent = "Invalid Member ID.";
      loginStatus.classList.add("error");
      return;
    }

    const data = doc.data();

    if (data.password !== password) {
      loginStatus.textContent = "Incorrect password.";
      loginStatus.classList.add("error");
      return;
    }

    // Save session locally
    localStorage.setItem("loggedInMember", memberId);

    window.location.href = "index.html";

  } catch (err) {
    console.error("Login error:", err);
    loginStatus.textContent = "Something went wrong.";
    loginStatus.classList.add("error");
  }
});
