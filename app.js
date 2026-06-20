const userIdInput = document.getElementById("userId");
const userPwInput = document.getElementById("userPw");
const signupBtn = document.getElementById("signupBtn");
const loginBtn = document.getElementById("loginBtn");
const logoutBtn = document.getElementById("logoutBtn");
const authMessage = document.getElementById("authMessage");

const authSection = document.getElementById("authSection");
const appSection = document.getElementById("appSection");
const loginStatus = document.getElementById("loginStatus");
const todayText = document.getElementById("todayText");

const assignmentForm = document.getElementById("assignmentForm");
const assignmentList = document.getElementById("assignmentList");
const urgentList = document.getElementById("urgentList");

const subjectInput = document.getElementById("subject");
const titleInput = document.getElementById("title");
const deadlineInput = document.getElementById("deadline");
const editIndexInput = document.getElementById("editIndex");
const saveBtn = document.getElementById("saveBtn");

const totalCount = document.getElementById("totalCount");
const doneCount = document.getElementById("doneCount");
const ongoingCount = document.getElementById("ongoingCount");
const soonCount = document.getElementById("soonCount");

let currentUser = localStorage.getItem("currentUser");
let currentFilter = "all";

todayText.textContent = new Date().toLocaleDateString("ko-KR", {
  year: "numeric",
  month: "long",
  day: "numeric",
  weekday: "long"
});

function getUsers() {
  return JSON.parse(localStorage.getItem("users") || "{}");
}

function saveUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

function getAssignmentKey() {
  return `assignments_${currentUser}`;
}

function getAssignments() {
  return JSON.parse(localStorage.getItem(getAssignmentKey()) || "[]");
}

function saveAssignments(assignments) {
  localStorage.setItem(getAssignmentKey(), JSON.stringify(assignments));
}

function showMessage(text, isError = false) {
  authMessage.textContent = text;
  authMessage.style.color = isError ? "#ef4444" : "#18a058";
}

function showApp() {
  authSection.classList.add("hidden");
  appSection.classList.remove("hidden");
  logoutBtn.classList.remove("hidden");
  loginStatus.textContent = `${currentUser}님`;
  renderAssignments();
}

function showAuth() {
  authSection.classList.remove("hidden");
  appSection.classList.add("hidden");
  logoutBtn.classList.add("hidden");
  loginStatus.textContent = "로그인 전";
}

signupBtn.addEventListener("click", () => {
  const id = userIdInput.value.trim();
  const pw = userPwInput.value.trim();

  if (!id || !pw) {
    showMessage("아이디와 비밀번호를 모두 입력하세요.", true);
    return;
  }

  const users = getUsers();

  if (users[id]) {
    showMessage("이미 존재하는 아이디입니다.", true);
    return;
  }

  users[id] = { password: pw };
  saveUsers(users);
  showMessage("회원가입이 완료되었습니다. 이제 로그인하세요.");
});

loginBtn.addEventListener("click", () => {
  const id = userIdInput.value.trim();
  const pw = userPwInput.value.trim();
  const users = getUsers();

  if (!users[id] || users[id].password !== pw) {
    showMessage("아이디 또는 비밀번호가 올바르지 않습니다.", true);
    return;
  }

  currentUser = id;
  localStorage.setItem("currentUser", currentUser);
  showApp();
});

logoutBtn.addEventListener("click", () => {
  currentUser = null;
  localStorage.removeItem("currentUser");
  userIdInput.value = "";
  userPwInput.value = "";
  showAuth();
});

assignmentForm.addEventListener("submit", (event) => {
  event.preventDefault();

  const subject = subjectInput.value.trim();
  const title = titleInput.value.trim();
  const deadline = deadlineInput.value;
  const editIndex = editIndexInput.value;

  if (!subject || !title || !deadline) {
    alert("과목명, 과제명, 마감일을 모두 입력하세요.");
    return;
  }

  const assignments = getAssignments();
  const assignmentData = {
    subject,
    title,
    deadline,
    done: false,
    createdAt: new Date().toISOString()
  };

  if (editIndex === "") {
    assignments.push(assignmentData);
  } else {
    assignmentData.done = assignments[editIndex].done;
    assignmentData.createdAt = assignments[editIndex].createdAt;
    assignments[editIndex] = assignmentData;
    saveBtn.textContent = "저장하기";
  }

  saveAssignments(assignments);
  assignmentForm.reset();
  editIndexInput.value = "";
  renderAssignments();
});

function getDayDiff(deadline) {
  const todayOnly = new Date(new Date().toDateString());
  const deadlineDate = new Date(deadline);
  return Math.ceil((deadlineDate - todayOnly) / (1000 * 60 * 60 * 24));
}

function updateStats(assignments) {
  const total = assignments.length;
  const done = assignments.filter((item) => item.done).length;
  const ongoing = total - done;
  const soon = assignments.filter((item) => {
    const diff = getDayDiff(item.deadline);
    return !item.done && diff >= 0 && diff <= 3;
  }).length;

  totalCount.textContent = total;
  doneCount.textContent = done;
  ongoingCount.textContent = ongoing;
  soonCount.textContent = soon;
}

function renderUrgent(assignments) {
  const urgent = assignments
    .filter((item) => {
      const diff = getDayDiff(item.deadline);
      return !item.done && diff >= 0 && diff <= 3;
    })
    .slice(0, 4);

  urgentList.innerHTML = "";

  if (urgent.length === 0) {
    urgentList.innerHTML = `<div class="empty">3일 이내 마감 과제가 없습니다.</div>`;
    return;
  }

  urgent.forEach((item) => {
    const diff = getDayDiff(item.deadline);
    const dayText = diff === 0 ? "D-Day" : `D-${diff}`;

    const div = document.createElement("div");
    div.className = "urgent-item";
    div.innerHTML = `
      <div>
        <strong>${escapeHtml(item.title)}</strong>
        <span>${escapeHtml(item.subject)} · ${item.deadline}</span>
      </div>
      <div class="day-chip">${dayText}</div>
    `;
    urgentList.appendChild(div);
  });
}

function renderAssignments() {
  const assignments = getAssignments();

  assignments.sort((a, b) => new Date(a.deadline) - new Date(b.deadline));
  saveAssignments(assignments);
  updateStats(assignments);
  renderUrgent(assignments);

  const filteredAssignments = assignments.filter((item) => {
    if (currentFilter === "ongoing") return !item.done;
    if (currentFilter === "done") return item.done;
    return true;
  });

  assignmentList.innerHTML = "";

  if (filteredAssignments.length === 0) {
    assignmentList.innerHTML = `<div class="empty">표시할 과제가 없습니다. 새 과제를 등록해보세요.</div>`;
    return;
  }

  filteredAssignments.forEach((item) => {
    const originalIndex = assignments.indexOf(item);
    const diff = getDayDiff(item.deadline);
    const isLate = !item.done && diff < 0;

    const statusText = item.done ? "완료" : "진행 중";
    const deadlineClass = isLate ? "deadline late" : "deadline";

    const div = document.createElement("div");
    div.className = "assignment-row";
    div.innerHTML = `
      <span>${escapeHtml(item.subject)}</span>
      <span class="assignment-title">${escapeHtml(item.title)}</span>
      <span class="${deadlineClass}">${item.deadline}${isLate ? " (마감 지남)" : ""}</span>
      <span><span class="status ${item.done ? "done" : "ongoing"}">${statusText}</span></span>
      <span class="actions">
        <button class="done-btn" onclick="toggleDone(${originalIndex})">${item.done ? "취소" : "완료"}</button>
        <button class="edit-btn" onclick="editAssignment(${originalIndex})">수정</button>
        <button class="delete-btn" onclick="deleteAssignment(${originalIndex})">삭제</button>
      </span>
    `;

    assignmentList.appendChild(div);
  });
}

function toggleDone(index) {
  const assignments = getAssignments();
  assignments[index].done = !assignments[index].done;
  saveAssignments(assignments);
  renderAssignments();
}

function editAssignment(index) {
  const assignments = getAssignments();
  const item = assignments[index];

  subjectInput.value = item.subject;
  titleInput.value = item.title;
  deadlineInput.value = item.deadline;
  editIndexInput.value = index;
  saveBtn.textContent = "수정 저장하기";

  document.getElementById("form").scrollIntoView({ behavior: "smooth" });
}

function deleteAssignment(index) {
  if (!confirm("이 과제를 삭제하시겠습니까?")) return;

  const assignments = getAssignments();
  assignments.splice(index, 1);
  saveAssignments(assignments);
  renderAssignments();
}

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (match) => {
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

document.querySelectorAll(".filter").forEach((button) => {
  button.addEventListener("click", () => {
    document.querySelectorAll(".filter").forEach((btn) => btn.classList.remove("active"));
    button.classList.add("active");
    currentFilter = button.dataset.filter;
    renderAssignments();
  });
});

if (currentUser) {
  showApp();
} else {
  showAuth();
}
