/* =========================
   CONFIG
========================= */
const API_URL = "http://localhost:5000/api";

/* =========================
   TOKEN MANAGEMENT
========================= */
function setToken(token) {
    localStorage.setItem("token", token);
}

function getToken() {
    return localStorage.getItem("token");
}

function removeToken() {
    localStorage.removeItem("token");
}

/* =========================
   AUTH HEADER
========================= */
function authHeader() {
    return {
        "Content-Type": "application/json",
        "Authorization": getToken()
    };
}

/* =========================
   LOGOUT
========================= */
const logoutBtn = document.getElementById("logoutBtn");

if (logoutBtn) {
    logoutBtn.onclick = () => {
        removeToken();
        window.location.href = "login.html";
    };
}

/* =========================
   REGISTER
========================= */
const registerForm = document.getElementById("registerForm");

if (registerForm) {
    registerForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const name = document.getElementById("name").value;
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const confirmPassword = document.getElementById("confirmPassword").value;
        const message = document.getElementById("message");

        if (password !== confirmPassword) {
            message.innerText = "Passwords do not match!";
            return;
        }

        try {
            const res = await fetch(`${API_URL}/register`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ name, email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                message.innerText = data.msg || "Registration failed";
                return;
            }

            message.innerText = "Registered successfully! Redirecting...";
            setTimeout(() => window.location.href = "login.html", 1500);

        } catch {
            message.innerText = "Server error!";
        }
    });
}

/* =========================
   LOGIN
========================= */
const loginForm = document.getElementById("loginForm");

if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const message = document.getElementById("message");

        try {
            const res = await fetch(`${API_URL}/login`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ email, password })
            });

            const data = await res.json();

            if (!res.ok) {
                message.innerText = data.msg || "Login failed";
                return;
            }

            setToken(data.token);
            window.location.href = "dashboard.html";

        } catch {
            message.innerText = "Server error!";
        }
    });
}

/* =========================
   LOAD USER (DASHBOARD)
========================= */
async function loadUser() {
    try {
        const res = await fetch(`${API_URL}/user`, {
            headers: authHeader()
        });

        if (!res.ok) {
            removeToken();
            window.location.href = "login.html";
            return;
        }

        const user = await res.json();

        const userName = document.getElementById("userName");
        if (userName) userName.innerText = user.name;

        const profileName = document.getElementById("profileName");
        const profileEmail = document.getElementById("profileEmail");

        if (profileName) profileName.innerText = user.name;
        if (profileEmail) profileEmail.innerText = user.email;

    } catch {
        console.log("Error loading user");
    }
}

if (document.getElementById("userName")) {
    loadUser();
}

/* =========================
   PROFILE MODAL
========================= */
const profileBtn = document.getElementById("profileBtn");
const profileModal = document.getElementById("profileModal");
const closeModal = document.getElementById("closeModal");

if (profileBtn && profileModal) {
    profileBtn.onclick = () => profileModal.style.display = "flex";
}

if (closeModal && profileModal) {
    closeModal.onclick = () => profileModal.style.display = "none";
}

/* =========================
   VOTE SYSTEM
========================= */
const voteForm = document.getElementById("voteForm");

if (voteForm) {
    voteForm.addEventListener("submit", (e) => {
        e.preventDefault();

        const selected = document.querySelector('input[name="candidate"]:checked');
        const message = document.getElementById("message");

        if (!selected) {
            message.innerText = "Select a candidate!";
            return;
        }

        const candidate = selected.value;

        const modal = document.getElementById("confirmModal");
        const confirmText = document.getElementById("confirmText");
        const yesBtn = document.getElementById("confirmYes");
        const noBtn = document.getElementById("confirmNo");

        confirmText.innerText = `Vote for ${candidate}?`;
        modal.style.display = "flex";

        noBtn.onclick = () => modal.style.display = "none";

        yesBtn.onclick = async () => {
            modal.style.display = "none";

            try {
                const res = await fetch(`${API_URL}/vote`, {
                    method: "POST",
                    headers: authHeader(),
                    body: JSON.stringify({ candidate })
                });

                const data = await res.json();

                if (!res.ok) {
                    message.innerText = data.msg || "Vote failed";
                    return;
                }

                message.innerText = "Vote submitted successfully!";

            } catch {
                message.innerText = "Server error!";
            }
        };
    });
}

/* =========================
   RESULTS SYSTEM
========================= */
async function loadResults() {
    try {
        const res = await fetch(`${API_URL}/results`);
        const votes = await res.json();

        const total = Object.values(votes).reduce((a, b) => a + b, 0);

        document.getElementById("votesA").innerText = votes["Candidate A"];
        document.getElementById("votesB").innerText = votes["Candidate B"];
        document.getElementById("votesC").innerText = votes["Candidate C"];

        if (total > 0) {
            document.getElementById("progressA").style.width = (votes["Candidate A"] / total * 100) + "%";
            document.getElementById("progressB").style.width = (votes["Candidate B"] / total * 100) + "%";
            document.getElementById("progressC").style.width = (votes["Candidate C"] / total * 100) + "%";
        }

        // Winner
        let winner = "No votes yet";
        let max = 0;

        for (let c in votes) {
            if (votes[c] > max) {
                max = votes[c];
                winner = c;
            }
        }

        const winnerName = document.getElementById("winnerName");
        if (winnerName) winnerName.innerText = winner;

    } catch {
        console.log("Error loading results");
    }
}

if (document.getElementById("resultsList")) {
    loadResults();

    const refreshBtn = document.getElementById("refreshResults");
    if (refreshBtn) refreshBtn.onclick = loadResults;
}