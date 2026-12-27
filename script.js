const STORAGE_EMP_KEY = "umaal_hr_employees_v1";
const STORAGE_ATT_KEY = "umaal_hr_attendance_v1";

const dateInput = document.getElementById("attendanceDate");
const monthInput = document.getElementById("summaryMonth");
const searchInput = document.getElementById("searchInput");
const clearSearchBtn = document.getElementById("clearSearchBtn");

const dailyTabBtn = document.getElementById("dailyTabBtn");
const monthlyTabBtn = document.getElementById("monthlyTabBtn");
const dailyView = document.getElementById("dailyView");
const monthlyView = document.getElementById("monthlyView");
const monthlyMetaText = document.getElementById("monthlyMetaText");

const addForm = document.getElementById("addEmployeeForm");
const nameInput = document.getElementById("empNameInput");
const roleInput = document.getElementById("empRoleInput");

const tbody = document.getElementById("employeeTableBody");
const monthlyTbody = document.getElementById("monthlyTableBody");

const totalLabelEl = document.getElementById("totalLabel");
const totalCountEl = document.getElementById("totalCount");
const presentCountEl = document.getElementById("presentCount");
const absentCountEl = document.getElementById("absentCount");
const leaveCountEl = document.getElementById("leaveCount");

const printReportBtn = document.getElementById("printReportBtn");
const exportCsvBtn = document.getElementById("exportCsvBtn");
const exportMonthlyCsvBtn = document.getElementById("exportMonthlyCsvBtn");

const today = new Date();
dateInput.valueAsDate = today;
monthInput.value = today.toISOString().slice(0, 7);

let activeView = "daily";

let employees = JSON.parse(localStorage.getItem(STORAGE_EMP_KEY)) || [
  { id: Date.now() + 1, name: "Ahmed Khan", role: "Sales Executive" },
  { id: Date.now() + 2, name: "Bilal Sheikh", role: "Inventory & Support" }
];

let attendance = JSON.parse(localStorage.getItem(STORAGE_ATT_KEY)) || {};

function saveData() {
  localStorage.setItem(STORAGE_EMP_KEY, JSON.stringify(employees));
  localStorage.setItem(STORAGE_ATT_KEY, JSON.stringify(attendance));
}

function getSelectedDate() {
  return dateInput.value || new Date().toISOString().split("T")[0];
}

function getSelectedMonth() {
  return monthInput.value || getSelectedDate().slice(0, 7);
}

function getFilteredEmployees() {
  const term = searchInput.value.trim().toLowerCase();
  if (!term) return employees;

  return employees.filter((emp) => {
    const nameMatch = emp.name.toLowerCase().includes(term);
    const roleMatch = (emp.role || "Staff").toLowerCase().includes(term);
    return nameMatch || roleMatch;
  });
}

function getMonthlyStatsForEmployee(empId, monthPrefix) {
  let present = 0;
  let absent = 0;
  let leave = 0;
  let markedDays = 0;

  Object.entries(attendance).forEach(([dateKey, dayMap]) => {
    if (!dateKey.startsWith(`${monthPrefix}-`)) return;
    const status = dayMap?.[empId];
    if (!status) return;
    markedDays++;
    if (status === "Present") present++;
    else if (status === "Absent") absent++;
    else if (status === "Leave") leave++;
  });

  const [yearStr, monthStr] = monthPrefix.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = year && month ? new Date(year, month, 0).getDate() : 30;
  const unmarked = Math.max(0, daysInMonth - markedDays);
  const rate = markedDays > 0 ? Math.round((present / markedDays) * 100) : 0;

  return { present, absent, leave, unmarked, markedDays, rate };
}

function setStatus(empId, status) {
  const date = getSelectedDate();
  if (!attendance[date]) attendance[date] = {};
  attendance[date][empId] = status;
  saveData();
  render();
}

function deleteEmployee(empId) {
  const emp = employees.find((e) => e.id === empId);
  if (!emp) return;
  if (!confirm(`Delete ${emp.name} from the employee list?`)) return;

  employees = employees.filter((e) => e.id !== empId);
  Object.keys(attendance).forEach((dateKey) => {
    delete attendance[dateKey][empId];
  });
  saveData();
  render();
}

function escapeHtml(str) {
  const div = document.createElement("div");
  div.textContent = str;
  return div.innerHTML;
}

function setView(view) {
  activeView = view;
  const isDaily = view === "daily";

  dailyTabBtn.classList.toggle("active", isDaily);
  monthlyTabBtn.classList.toggle("active", !isDaily);

  dailyView.hidden = !isDaily;
  monthlyView.hidden = isDaily;

  render();
}

function renderDaily(filtered) {
  const date = getSelectedDate();
  const dayRecords = attendance[date] || {};

  let present = 0;
  let absent = 0;
  let leave = 0;

  if (filtered.length === 0) {
    tbody.innerHTML = `<tr><td colspan="5" class="empty-row">No matching employees found.</td></tr>`;
  } else {
    tbody.innerHTML = filtered
      .map((emp, idx) => {
        const current = dayRecords[emp.id] || "";
        if (current === "Present") present++;
        if (current === "Absent") absent++;
        if (current === "Leave") leave++;

        return `
          <tr data-emp-id="${emp.id}">
            <td>${idx + 1}</td>
            <td class="emp-name">${escapeHtml(emp.name)}</td>
            <td class="emp-role">${escapeHtml(emp.role || "Staff")}</td>
            <td>
              <div class="status-group">
                <button type="button" class="status-btn present ${current === "Present" ? "active" : ""}" data-status="Present">Present</button>
                <button type="button" class="status-btn absent ${current === "Absent" ? "active" : ""}" data-status="Absent">Absent</button>
                <button type="button" class="status-btn leave ${current === "Leave" ? "active" : ""}" data-status="Leave">Leave</button>
              </div>
            </td>
            <td class="del-col">
              <button type="button" class="btn-delete" data-action="delete">Delete</button>
            </td>
          </tr>
        `;
      })
      .join("");
  }

  totalLabelEl.textContent = searchInput.value.trim() ? "Filtered Employees" : "Total Employees";
  totalCountEl.textContent = filtered.length;
  presentCountEl.textContent = present;
  absentCountEl.textContent = absent;
  leaveCountEl.textContent = leave;
}

function renderMonthly(filtered) {
  const monthPrefix = getSelectedMonth();
  monthlyMetaText.textContent = `Monthly summary for ${monthPrefix} (${filtered.length} employee${filtered.length === 1 ? "" : "s"})`;

  let totalPresent = 0;
  let totalAbsent = 0;
  let totalLeave = 0;

  if (filtered.length === 0) {
    monthlyTbody.innerHTML = `<tr><td colspan="8" class="empty-row">No matching employees found for ${escapeHtml(monthPrefix)}.</td></tr>`;
  } else {
    monthlyTbody.innerHTML = filtered
      .map((emp, idx) => {
        const stats = getMonthlyStatsForEmployee(emp.id, monthPrefix);
        totalPresent += stats.present;
        totalAbsent += stats.absent;
        totalLeave += stats.leave;

        return `
          <tr>
            <td>${idx + 1}</td>
            <td class="emp-name">${escapeHtml(emp.name)}</td>
            <td class="emp-role">${escapeHtml(emp.role || "Staff")}</td>
            <td><span class="pill-count pill-present">${stats.present}</span></td>
            <td><span class="pill-count pill-absent">${stats.absent}</span></td>
            <td><span class="pill-count pill-leave">${stats.leave}</span></td>
            <td><span class="pill-count pill-unmarked">${stats.unmarked}</span></td>
            <td class="rate-text">${stats.markedDays > 0 ? `${stats.rate}%` : "—"}</td>
          </tr>
        `;
      })
      .join("");
  }

  totalLabelEl.textContent = `Employees (${monthPrefix})`;
  totalCountEl.textContent = filtered.length;
  presentCountEl.textContent = totalPresent;
  absentCountEl.textContent = totalAbsent;
  leaveCountEl.textContent = totalLeave;
}

function render() {
  const filtered = getFilteredEmployees();
  if (activeView === "daily") {
    renderDaily(filtered);
  } else {
    renderMonthly(filtered);
  }
}

function downloadCsv(filename, rows) {
  const csv = rows.map((r) => r.join(",")).join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

tbody.addEventListener("click", (e) => {
  const row = e.target.closest("tr[data-emp-id]");
  if (!row) return;
  const empId = Number(row.dataset.empId);

  const statusBtn = e.target.closest(".status-btn");
  if (statusBtn) {
    setStatus(empId, statusBtn.dataset.status);
    return;
  }

  const deleteBtn = e.target.closest('[data-action="delete"]');
  if (deleteBtn) {
    deleteEmployee(empId);
  }
});

addForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const name = nameInput.value.trim();
  const role = roleInput.value.trim();
  if (!name) return;

  employees.push({
    id: Date.now(),
    name,
    role: role || "Staff"
  });

  nameInput.value = "";
  roleInput.value = "";
  saveData();
  render();
});

dailyTabBtn.addEventListener("click", () => setView("daily"));
monthlyTabBtn.addEventListener("click", () => setView("monthly"));

searchInput.addEventListener("input", render);
clearSearchBtn.addEventListener("click", () => {
  searchInput.value = "";
  render();
});

dateInput.addEventListener("change", () => {
  monthInput.value = getSelectedDate().slice(0, 7);
  render();
});

monthInput.addEventListener("change", render);
printReportBtn.addEventListener("click", () => window.print());

exportCsvBtn.addEventListener("click", () => {
  const date = getSelectedDate();
  const dayRecords = attendance[date] || {};
  const filtered = getFilteredEmployees();
  const rows = [["Date", "Employee Name", "Role", "Status"]];

  filtered.forEach((emp) => {
    rows.push([
      date,
      `"${emp.name.replace(/"/g, '""')}"`,
      `"${(emp.role || "Staff").replace(/"/g, '""')}"`,
      dayRecords[emp.id] || "Unmarked"
    ]);
  });

  downloadCsv(`umaal-attendance-${date}.csv`, rows);
});

exportMonthlyCsvBtn.addEventListener("click", () => {
  const monthPrefix = getSelectedMonth();
  const filtered = getFilteredEmployees();
  const rows = [["Month", "Employee Name", "Role", "Present", "Absent", "Leave", "Unmarked", "Attendance %"]];

  filtered.forEach((emp) => {
    const s = getMonthlyStatsForEmployee(emp.id, monthPrefix);
    rows.push([
      monthPrefix,
      `"${emp.name.replace(/"/g, '""')}"`,
      `"${(emp.role || "Staff").replace(/"/g, '""')}"`,
      s.present,
      s.absent,
      s.leave,
      s.unmarked,
      s.markedDays > 0 ? `${s.rate}%` : "N/A"
    ]);
  });

  downloadCsv(`umaal-attendance-monthly-${monthPrefix}.csv`, rows);
});

render();
