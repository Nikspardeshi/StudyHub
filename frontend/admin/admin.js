
const API_URL = "https://studyhub-backend-9bkr.onrender.com/api";

const loginSection = document.getElementById("loginSection");
const dashboardSection = document.getElementById("dashboardSection");

const loginForm = document.getElementById("loginForm");
const loginMessage = document.getElementById("loginMessage");

const uploadForm = document.getElementById("uploadForm");
const uploadMessage = document.getElementById("uploadMessage");

const papersList = document.getElementById("papersList");
const totalPapers = document.getElementById("totalPapers");

function showDashboard() {
    loginSection.classList.add("hidden");
    dashboardSection.classList.remove("hidden");
    loadPapers();
}

function showLogin() {
    dashboardSection.classList.add("hidden");
    loginSection.classList.remove("hidden");
}

// ADMIN LOGIN
loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const username = document.getElementById("username").value.trim();
    const password = document.getElementById("password").value;
    const loginBtn = document.getElementById("loginBtn");

    loginBtn.disabled = true;
    loginBtn.textContent = "Logging in...";
    loginMessage.textContent = "";

    try {
        const response = await fetch(`${API_URL}/admin/login`, {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ username, password })
        });

        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Login failed");
        }

        if (!data.token) {
            throw new Error("Login token was not received");
        }

        sessionStorage.setItem("adminToken", data.token);

        loginForm.reset();
        loginMessage.textContent = "";

        showDashboard();

    } catch (error) {
        loginMessage.textContent = error.message;
        loginMessage.style.color = "red";
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login to Dashboard";
    }
});

// UPLOAD QUESTION PAPER
uploadForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const token = sessionStorage.getItem("adminToken");

    if (!token) {
        alert("Please login again.");
        logout();
        return;
    }

    const file = document.getElementById("paperFile").files[0];

    if (!file || file.type !== "application/pdf") {
        uploadMessage.textContent = "Please select a valid PDF file.";
        uploadMessage.style.color = "red";
        return;
    }

    if (file.size > 15 * 1024 * 1024) {
        uploadMessage.textContent = "PDF size must not exceed 15 MB.";
        uploadMessage.style.color = "red";
        return;
    }

    const formData = new FormData();

    formData.append("courseYear", document.getElementById("courseYear").value);
    formData.append("semester", document.getElementById("semester").value);
    formData.append("subject", document.getElementById("subject").value.trim());
    formData.append("examYear", document.getElementById("examYear").value);
    formData.append("paper", file);

    const uploadBtn = document.getElementById("uploadBtn");

    uploadBtn.disabled = true;
    uploadBtn.textContent = "Uploading...";
    uploadMessage.textContent = "";

    try {
        const response = await fetch(`${API_URL}/question-papers/upload`, {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${token}`
            },
            body: formData
        });

        const data = await response.json();

        if (!response.ok) {
            if (response.status === 401 || response.status === 403) {
                logout();
                throw new Error("Session expired. Please login again.");
            }

            throw new Error(data.message || "Upload failed");
        }

        uploadMessage.textContent =
            data.message || "Question paper uploaded successfully!";
        uploadMessage.style.color = "green";

        uploadForm.reset();
        await loadPapers();

    } catch (error) {
        uploadMessage.textContent = error.message;
        uploadMessage.style.color = "red";
    } finally {
        uploadBtn.disabled = false;
        uploadBtn.textContent = "Upload Question Paper";
    }
});

// LOAD QUESTION PAPERS
async function loadPapers() {
    papersList.textContent = "Loading papers...";

    try {
        const response = await fetch(`${API_URL}/question-papers`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.message || "Unable to load papers");
        }

        const papers = Array.isArray(data)
            ? data
            : (data.papers || data.questionPapers || []);

        totalPapers.textContent = papers.length;
        papersList.replaceChildren();

        if (papers.length === 0) {
            const empty = document.createElement("p");
            empty.className = "empty-message";
            empty.textContent = "No question papers uploaded yet.";
            papersList.appendChild(empty);
            return;
        }

        papers.forEach((paper) => {
            const card = document.createElement("div");
            card.className = "paper-card";

            const details = document.createElement("div");

            const heading = document.createElement("h3");
            heading.textContent = paper.subject || "Question Paper";

            const info = document.createElement("p");
            info.textContent =
                `${paper.courseYear || ""} | Semester ${paper.semester || ""} | Exam Year: ${paper.examYear || ""}`;

            details.append(heading, info);

            const viewLink = document.createElement("a");
            viewLink.className = "view-btn";
            viewLink.textContent = "View PDF";

            const fileId = paper.fileId || paper.file_id;

            if (fileId) {
                viewLink.href =
                    `${API_URL}/question-papers/file/${encodeURIComponent(fileId)}`;
                viewLink.target = "_blank";
                viewLink.rel = "noopener noreferrer";
            } else {
                viewLink.textContent = "PDF unavailable";
                viewLink.removeAttribute("href");
            }

            card.append(details, viewLink);
            papersList.appendChild(card);
        });

    } catch (error) {
        papersList.textContent = "Error loading papers: " + error.message;
        totalPapers.textContent = "0";
    }
}

// LOGOUT
function logout() {
    sessionStorage.removeItem("adminToken");
    uploadForm.reset();
    showLogin();
}

document.getElementById("logoutBtn").addEventListener("click", logout);

document.getElementById("refreshBtn").addEventListener("click", loadPapers);

// CHECK LOGIN SESSION
if (sessionStorage.getItem("adminToken")) {
    showDashboard();
} else {
    showLogin();
}
