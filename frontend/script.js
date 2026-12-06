
const API_URL = "https://studyhub-backend-9bkr.onrender.com/api";
const BACKEND_URL = "https://studyhub-backend-9bkr.onrender.com";
let selectedYear = "";
let selectedSemester = "";
let allPapers = [];

// ======================================
// ADMIN LOGIN MODAL
// ======================================

function openAdminLogin() {
    const modal = document.getElementById("adminLoginModal");
    modal.classList.add("open");
    modal.setAttribute("aria-hidden", "false");
    document.getElementById("homeAdminUsername").focus();
}

function closeAdminLogin() {
    const modal = document.getElementById("adminLoginModal");
    modal.classList.remove("open");
    modal.setAttribute("aria-hidden", "true");
}

document.getElementById("homeAdminLoginForm").addEventListener("submit", async function(event) {
    event.preventDefault();

    const username = document.getElementById("homeAdminUsername").value.trim();
    const password = document.getElementById("homeAdminPassword").value;
    const loginBtn = document.getElementById("homeAdminLoginBtn");
    const loginMessage = document.getElementById("homeAdminLoginMessage");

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
        window.location.href = "admin/index.html";
    } catch (error) {
        loginMessage.textContent = error.message;
    } finally {
        loginBtn.disabled = false;
        loginBtn.textContent = "Login to Dashboard";
    }
});

document.addEventListener("keydown", function(event) {
    if (event.key === "Escape") {
        closeAdminLogin();
    }
});

// ======================================
// SHOW PAGE
// ======================================

function showPage(pageId) {
    document.querySelectorAll(".page").forEach(function(page) {
        page.classList.remove("active");
    });

    document.getElementById(pageId).classList.add("active");
}

// ======================================
// START BUTTON
// ======================================

function goToYearPage() {
    showPage("yearPage");
}

// ======================================
// SELECT YEAR
// ======================================

function selectYear(year) {
    selectedYear = year;

    const semesterData = {
        FY: [1, 2],
        SY: [3, 4],
        TY: [5, 6]
    };

    document.getElementById("semesterHeading").textContent =
        `${year} - Select Semester`;

    const semesterCards = document.getElementById("semesterCards");
    semesterCards.innerHTML = "";

    semesterData[year].forEach(function(semester) {
        const card = document.createElement("div");
        card.className = "semester-card";

        card.innerHTML = `
            <h3>Semester ${semester}</h3>
            <p>View Question Papers</p>
        `;

        card.onclick = function() {
            selectSemester(semester);
        };

        semesterCards.appendChild(card);
    });

    showPage("semesterPage");
}

// ======================================
// SELECT SEMESTER
// ======================================

async function selectSemester(semester) {
    selectedSemester = semester;

    document.getElementById("paperHeading").textContent =
        `${selectedYear} - Semester ${semester}`;

    document.getElementById("searchBox").value = "";
    document.getElementById("loading").style.display = "block";
    document.getElementById("paperList").innerHTML = "";

    showPage("paperPage");

    try {
        const response = await fetch(
            `${API_URL}/question-papers?year=${encodeURIComponent(selectedYear)}&semester=${semester}`
        );

        if (!response.ok) {
            throw new Error(`Server error: ${response.status}`);
        }

        const data = await response.json();

        allPapers = Array.isArray(data)
            ? data
            : (data.papers || data.questionPapers || []);

        if (!Array.isArray(allPapers)) {
            throw new Error("Invalid question paper data received.");
        }

        allPapers = allPapers.filter(function(paper) {
            const courseYear = paper.courseYear || paper.year;

            return (
                courseYear === selectedYear &&
                Number(paper.semester) === Number(selectedSemester)
            );
        });

        document.getElementById("loading").style.display = "none";

        displayPapers(allPapers);
    }

    catch(error) {
        console.error("Question Paper Error:", error);

        document.getElementById("loading").style.display = "none";

        document.getElementById("paperList").innerHTML = `
            <div class="no-paper">
                <h3>Unable to Load Question Papers</h3>
                <p>${escapeHTML(error.message)}</p>
                <p>Please check your backend server and try again.</p>
            </div>
        `;
    }
}

// ======================================
// GET PDF URL
// ======================================

function getPDFUrl(paper) {

    const fileId = paper.fileId || paper.file_id;

    if (fileId) {
        return `${API_URL}/question-papers/file/${encodeURIComponent(fileId)}`;
    }

    if (typeof paper.fileUrl === "string" && paper.fileUrl.trim()) {
        const url = new URL(paper.fileUrl, BACKEND_URL);

        if (url.protocol === "http:" || url.protocol === "https:") {
            return url.href;
        }
    }

    return null;
}

// ======================================
// DISPLAY PAPERS
// ======================================

function displayPapers(papers) {

    const paperList = document.getElementById("paperList");
    paperList.innerHTML = "";

    if (!papers || papers.length === 0) {
        paperList.innerHTML = `
            <div class="no-paper">
                <h3>No Question Papers Found</h3>
                <p>Admin has not uploaded any paper for this semester.</p>
            </div>
        `;
        return;
    }

    papers.forEach(function(paper) {

        const div = document.createElement("div");
        div.className = "paper";

        const heading = document.createElement("h3");
        heading.textContent = paper.subject || "Question Paper";

        const examInfo = document.createElement("p");
        examInfo.textContent = `Exam Year: ${paper.examYear || "N/A"}`;

        const buttons = document.createElement("div");
        buttons.className = "paper-buttons";

        const pdfUrl = getPDFUrl(paper);

        if (pdfUrl) {

            const viewButton = document.createElement("a");
            viewButton.className = "view-btn";
            viewButton.href = pdfUrl;
            viewButton.target = "_blank";
            viewButton.rel = "noopener noreferrer";
            viewButton.textContent = "VIEW";

            const downloadButton = document.createElement("a");
            downloadButton.className = "download-btn";
            downloadButton.href = pdfUrl;
            downloadButton.download =
                paper.originalName || `${paper.subject || "question-paper"}.pdf`;
            downloadButton.textContent = "DOWNLOAD";

            buttons.append(viewButton, downloadButton);

        } else {

            const unavailable = document.createElement("p");
            unavailable.textContent = "PDF file reference is missing.";
            buttons.appendChild(unavailable);

            console.error("PDF reference missing:", paper);
        }

        div.append(heading, examInfo, buttons);
        paperList.appendChild(div);
    });
}

// ======================================
// SEARCH
// ======================================

function searchPapers() {

    const search = document
        .getElementById("searchBox")
        .value
        .toLowerCase()
        .trim();

    const filtered = allPapers.filter(function(paper) {

        const subject = String(paper.subject || "").toLowerCase();
        const examYear = String(paper.examYear || "");

        return (
            subject.includes(search) ||
            examYear.includes(search)
        );
    });

    displayPapers(filtered);
}

// ======================================
// HTML SECURITY
// ======================================

function escapeHTML(text) {

    return String(text).replace(/[&<>"']/g, function(match) {

        const map = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return map[match];
    });
}
