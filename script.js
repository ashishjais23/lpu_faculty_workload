/*
  VIVA QUICK JAVASCRIPT GUIDE — these comments do not change the program.
  const creates a value that is not reassigned; let creates a value that can change later.
  Arrays [] store ordered lists, for example days, periods and faculty records.
  Objects {} store named properties, for example a faculty member's id, name and department.
  for / for...of loops repeat logic for every required item.
  function groups reusable logic; an arrow function uses the shorter syntax: item => result.
  document.getElementById() and querySelectorAll() select HTML elements through the DOM.
  innerHTML adds generated HTML; textContent safely writes only plain text.
  addEventListener() waits for browser events such as click, submit, input and change.
  event.preventDefault() stops a form from reloading the page before JavaScript validates it.
  FormData reads values entered in a form.
  map() transforms items; filter() keeps matching items; find() returns one matching item;
  some() checks whether any item matches; includes() checks whether a value exists.
  localStorage saves small key-value demo data in the browser after refresh; JSON converts
  JavaScript objects to/from storage text.
  Date is used for timetable weeks, leave dates and today's displayed date.
  if/else checks conditions, for example valid login, available room or eligible substitute.
  The code is frontend demo logic; a real production version would also use a secure backend/database.
*/
// Shared timetable configuration and application state.
const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const periods = ["09:20", "10:10", "11:00", "11:50", "12:40", "13:30", "14:20", "15:10", "16:00"];
const rooms = [];
for (let floor = 1; floor <= 4; floor++) {
  for (let room = 1; room <= 8; room++) rooms.push("27-" + floor + "0" + room);
}
const semesters = [1, 2, 3, 4, 5, 6, 7, 8];
const adminPages = {
  overview: "Overview", faculty: "Faculty",
  allocations: "Allocations", timetable: "Weekly timetable",
  leaves: "Leave & substitutes", reports: "Reports"
};
const teacherPages = { personal: "My dashboard", workload: "My workload", requests: "My leave" };
const storageKey = "lpu-faculty-planner-demo";
const element = id => document.getElementById(id);
let user = null;
let reviewId = null;

// Creates the initial demo data when the browser has no saved records yet.
function sampleData() {
  const cs = "Computer Science";
  const it = "Information Technology";
  const math = "Mathematics";
  const faculty = [
    ["F001", "Rahul Sharma", cs, "rahul.sharma", 16, "CSE326, INT108"],
    ["F002", "Priya Verma", cs, "priya.verma", 18, "CSE326, CSE111"],
    ["F003", "Aman Singh", it, "aman.singh", 14, "CSE111, INT108, CSE326"],
    ["F004", "Neha Gupta", cs, "neha.gupta", 16, "CSE326, INT108, CSE111"],
    ["F005", "Meera Kaur", math, "meera.kaur", 15, "MTH165"]
  ].map(([id, name, department, email, limit, skills], key) => ({
    key: key + 1, id, name, department, email: email + "@college.edu", limit, skills, password: "teach 123"
  }));
  const courses = [
    ["CSE326", "Web Technology", cs, 3],
    ["INT108", "Python Programming", cs, 3],
    ["MTH165", "Engineering Mathematics", math, 1],
    ["CSE111", "Computing Fundamentals", it, 1],
    ["ECE120", "Electronics Practical", "Electronics", 1],
    ["PHY175", "Physics", "Physics", 1],
    ["CHE110", "Environmental Studies", "Science", 1]
  ].map(([code, name, department, semester], key) => ({
    key: key + 1, code, name, department, semester
  }));
  const allocations = [
    // Faculty, course, weekday, start time, section, room
    [1, 1, 0, "09:20", "K3P26", "27-104"],
    [1, 2, 0, "10:10", "K3P26", "27-104"],
    [3, 4, 0, "09:20", "K3P27", "27-401"],
    [5, 3, 0, "11:00", "K3P26", "27-105"],
    [2, 4, 1, "09:20", "K3P27", "27-401"],
    [1, 1, 1, "10:10", "K3P26", "27-104"],
    [4, 2, 1, "10:10", "K3P27", "27-404"],
    [5, 3, 1, "11:50", "K3P27", "27-105"],
    [1, 2, 2, "09:20", "K3P26", "27-104"],
    [3, 4, 2, "10:10", "K3P26", "27-401"],
    [2, 1, 2, "11:00", "K3P27", "27-404"],
    [5, 3, 2, "14:20", "K3P26", "27-105"],
    [4, 4, 3, "09:20", "K3P27", "27-402", "Laboratory"],
    [3, 1, 3, "10:10", "K3P27", "27-403", "Laboratory"],
    [1, 1, 3, "11:00", "K3P26", "27-403", "Laboratory"],
    [5, 3, 3, "14:20", "K3P27", "27-105"],
    [3, 2, 4, "09:20", "K3P27", "27-404", "Project Supervision"],
    [1, 2, 4, "10:10", "K3P26", "27-104"],
    [2, 4, 4, "11:00", "K3P27", "27-401"],
    [4, 1, 4, "11:50", "K3P28", "27-404"],
    [1, 1, 5, "09:20", "K3P26", "27-104"],
    [4, 2, 5, "10:10", "K3P27", "27-404"],
    [5, 3, 5, "11:00", "K3P26", "27-105"]
  ].map(([teacher, course, day, period, section, room, responsibility = "Teaching"], key) => ({
    key: key + 1, teacher, course, day, period, section, room, responsibility,
    semester: courses[course - 1].semester, notes: ""
  }));
  return { faculty, courses, allocations, leaves: [], nextKey: 100 };
}

let data = sampleData();
try {
  const saved = localStorage.getItem(storageKey) || localStorage.getItem("faculty-workload-planner-v2");
  if (saved) {
    data = JSON.parse(saved);
    for (const person of data.faculty) {
      if (!person.password || person.password === "teach123") person.password = "teach 123";
    }
  }
} catch {
  element("login-error").textContent = "Saved data could not be loaded. The sample records are available.";
}

// Browser storage and small utility helpers used throughout the application.
function save(message) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(data));
    notify(message);
  } catch {
    notify(message + " Browser storage is unavailable. These changes will last until refresh.", true);
  }
}

const teacher = key => data.faculty.find(item => item.key === key);
const course = key => data.courses.find(item => item.key === key);
const normalize = text => text.trim().toLowerCase();
const twoDigits = value => String(value).padStart(2, "0");

function dateKey(date = new Date()) {
  return date.getFullYear() + "-" + twoDigits(date.getMonth() + 1) + "-" + twoDigits(date.getDate());
}

function dateAt(date, offset = 0) {
  const value = new Date(date + "T11:50:00");
  value.setDate(value.getDate() + offset);
  return value;
}

const weekday = date => (dateAt(date).getDay() + 6) % 7;
const monday = date => dateKey(dateAt(date, -weekday(date)));
const ends = ["10:10", "11:00", "11:50", "12:40", "13:30", "14:20", "15:10", "16:00", "16:50"];
const timeLabel = start => start + "–" + ends[periods.indexOf(start)];

function escape(text) {
  const span = document.createElement("span");
  span.textContent = String(text);
  return span.innerHTML.replaceAll('"', "&quot;").replaceAll("'", "&#39;");
}

function choices(items, first) {
  const options = first ? [["", first]].concat(items) : items;
  return options.map(([value, label]) =>
    `<option value="${escape(value)}">${escape(label)}</option>`).join("");
}

function fillSelect(id, items, first) {
  const select = element(id);
  const previous = select.value;
  select.innerHTML = choices(items, first);
  if (items.some(([value]) => String(value) === previous)) select.value = previous;
}

function table(headers, rows, caption = "") {
  const title = caption ? `<caption>${caption}</caption>` : "";
  const headings = headers.map(label => `<th scope="col">${label}</th>`).join("");
  const body = rows.map(row => `<tr><td>${row.join("</td><td>")}</td></tr>`).join("") ||
    `<tr><td colspan="${headers.length}">No records to display.</td></tr>`;
  return `<div class="table-wrap"><table>${title}<thead><tr>${headings}</tr></thead><tbody>${body}</tbody></table></div>`;
}

function cards(items) {
  return items.map(([label, value]) =>
    '<article class="stat">' + label + '<strong>' + value + '</strong></article>').join("");
}

function badge(status) {
  return '<span class="badge ' + status.toLowerCase().split(" ").pop() + '">' + status + '</span>';
}

function notify(message, error = false) {
  const notice = element("notice");
  notice.hidden = !message;
  notice.textContent = message;
  notice.className = error ? "error" : "";
  if (message) notice.scrollIntoView({ block: "nearest" });
}

function action(label, operation, type, key) {
  const danger = ["Delete", "Reject"].includes(label) ? " danger" : "";
  return '<button type="button" class="small secondary' + danger + '" data-action="' + operation +
    '" data-type="' + type + '" data-key="' + key + '">' + label + '</button>';
}

function rowActions(type, key) {
  return action("Edit", "edit", type, key) + action("Delete", "delete", type, key);
}

// An approved request adds dated coverage; the regular allocation stays in place.
function coverage() {
  const entries = [];
  for (const request of data.leaves) {
    if (request.status !== "Approved") continue;
    for (const item of request.items) {
      entries.push({ ...item.class, date: request.date, substitute: item.substitute });
    }
  }
  return entries;
}

function classesOn(date) {
  const changes = coverage().filter(item => item.date === date);
  return data.allocations.filter(item => item.day === weekday(date)).map(item => {
    const covered = changes.find(change => change.key === item.key);
    return { ...item, date, substitute: covered ? covered.substitute : 0 };
  }).sort((a, b) => a.period.localeCompare(b.period));
}

function classesFor(date, teacherKey) {
  return classesOn(date).filter(item => item.teacher === teacherKey || item.substitute === teacherKey);
}

function weeklyWorkload(key, date) {
  let regular = 0;
  let cover = 0;
  const start = monday(date);
  for (let day = 0; day < days.length; day++) {
    for (const item of classesOn(dateKey(dateAt(start, day)))) {
      if (item.substitute === key) cover++;
      if (item.teacher === key && !item.substitute) regular++;
    }
  }
  return { regular, cover, total: regular + cover };
}

function isFree(key, date, period) {
  const hasClass = classesOn(date).some(item => (item.substitute || item.teacher) === key && item.period === period);
  const onLeave = data.leaves.some(request => request.teacher === key && request.date === date &&
    request.status !== "Rejected" && request.items.some(item => item.class.period === period));
  return !hasClass && !onLeave;
}

function compatible(faculty, item) {
  const code = course(item.course).code;
  const skills = faculty.skills.toUpperCase().split(",").map(skill => skill.trim());
  return skills.includes(code) || data.allocations.some(record =>
    record.teacher === faculty.key && record.course === item.course);
}

function suggestions(item, date) {
  const available = [];
  for (const faculty of data.faculty) {
    if (faculty.key === item.teacher) continue;
    if (!compatible(faculty, item)) continue;
    if (!isFree(faculty.key, date, item.period)) continue;
    available.push(faculty);
  }
  return available;
}

// Timetable, workload and leave-calculation helpers.
function classRows(items, teacherView = false) {
  return items.map(item => {
    const original = escape(teacher(item.teacher).name);
    let status = "Regular";
    if (item.substitute) {
      if (teacherView && item.substitute === user.key) status = "Covering for " + original;
      else status = "Covered by " + escape(teacher(item.substitute).name);
    }
    return [timeLabel(item.period), escape(course(item.course).name), escape(item.room),
      escape(item.section), item.semester, teacherView ? status : original, ...(teacherView ? [] : [status])];
  });
}

function classTable(items, personal = false, caption = "") {
  const headers = ["Time", "Subject", "Room", "Section", "Semester"];
  if (!personal) headers.push("Assigned faculty");
  headers.push("Coverage");
  return table(headers, classRows(items, personal), caption);
}

// UI rendering functions: convert the current data into dashboard content.
function renderWeek(personal = false) {
  const selected = element(personal ? "teacher-week" : "week-date").value || dateKey();
  const start = monday(selected);
  let html = "";
  for (let day = 0; day < days.length; day++) {
    const date = dateKey(dateAt(start, day));
    let items = personal ? classesFor(date, user.key) : classesOn(date);
    if (!personal) {
      const filterTeacher = Number(element("filter-teacher").value);
      const filterDay = element("filter-day").value;
      const department = element("filter-department").value;
      if (filterDay !== "" && Number(filterDay) !== day) continue;
      items = items.filter(item => {
        const assigned = teacher(item.teacher);
        const substitute = teacher(item.substitute);
        return (!filterTeacher || item.teacher === filterTeacher || item.substitute === filterTeacher) &&
          (!department || assigned.department === department || (substitute && substitute.department === department));
      });
    }
    html += '<div class="week">' + classTable(items, personal, days[day] + " · " + date) + '</div>';
  }
  element(personal ? "teacher-weekly" : "weekly").innerHTML = html;
}

function loadTable(date, filter) {
  const rows = [];
  for (const faculty of data.faculty) {
    const load = weeklyWorkload(faculty.key, date);
    const status = load.total > faculty.limit ? "Limit exceeded" : "Within limit";
    if (filter && filter !== status) continue;
    rows.push([escape(faculty.name), escape(faculty.id), load.regular, load.cover,
      faculty.limit, load.total, badge(status)]);
  }
  return table(["Faculty", "ID", "Regular lectures", "Substitute lectures", "Maximum lectures", "Total", "Status"], rows);
}

function renderOverview() {
  const today = dateKey();
  const pending = data.leaves.filter(item => item.status === "Pending");
  const overloaded = [];
  for (const person of data.faculty) {
    const count = weeklyWorkload(person.key, today).total;
    if (count > person.limit) overloaded.push(escape(person.name) + " (" + count + " / " + person.limit + ")");
  }
  element("stats").innerHTML = cards([
    ["Total faculty", data.faculty.length], ["Faculty over weekly limit", overloaded.join("<br>") || "None"],
    ["Pending leave applications", pending.length]
  ]);
  const uncovered = pending.filter(request => request.date === today);
  element("needs-cover").innerHTML = uncovered.length ? leaveTable(uncovered) :
    "<p>No classes marked as needing cover today.</p>";
  element("overview-approved").innerHTML = leaveTable(data.leaves.filter(item => item.status === "Approved"));
}

function renderFaculty() {
  const search = normalize(element("faculty-search").value);
  const rows = data.faculty.filter(item => normalize(item.name + " " + item.id).includes(search))
    .map(item => [escape(item.id), escape(item.name), escape(item.department), escape(item.email), item.limit,
      escape(item.skills || "—"), rowActions("faculty", item.key)]);
  element("faculty-list").innerHTML = table(["ID", "Name", "Department", "Email", "Limit", "Expertise", "Actions"], rows);
}

function allocationTable(items, editable = false) {
  const rows = items.map(item => {
    const row = [escape(teacher(item.teacher).name), escape(course(item.course).name), item.semester,
      escape(item.section), item.day < 0 ? "Unscheduled" : days[item.day] + " " + timeLabel(item.period),
      escape(item.room || "—"), escape(item.responsibility)];
    if (editable) row.push(rowActions("allocations", item.key));
    return row;
  });
  const headers = ["Faculty", "Subject", "Semester", "Section", "Schedule", "Room", "Responsibility"];
  if (editable) headers.push("Actions");
  return table(headers, rows);
}

function renderReports() {
  const date = element("report-date").value || dateKey();
  element("report-list").innerHTML = loadTable(date, element("report-filter").value);
}

function renderAdmin() {
  const teachers = data.faculty.map(item => [item.key, item.name + " · " + item.id]);
  fillSelect("allocation-teacher", teachers, "Choose faculty");
  fillSelect("allocation-course", data.courses.map(item => [item.key, item.code + " · " + item.name]), "Choose course");
  const sections = ["K3P26", "K3P27", "K3P28"];
  for (const item of data.allocations) {
    if (!sections.includes(item.section)) sections.push(item.section);
  }
  fillSelect("allocation-section", sections.map(section => [section, section]), "Choose section");
  fillSelect("filter-teacher", teachers, "All teachers");
  const departments = [];
  for (const item of data.faculty) {
    if (!departments.includes(item.department)) departments.push(item.department);
  }
  departments.sort();
  fillSelect("filter-department", departments.map(item => [item, item]), "All departments");
  renderOverview();
  renderFaculty();
  element("allocation-list").innerHTML = allocationTable(data.allocations, true);
  renderWeek();
  renderReports();
  renderLeaves();
  updateAllocationChoices();
}

function renderTeacher() {
  const requests = data.leaves.filter(request => request.teacher === user.key);
  element("profile").innerHTML = "<h2>" + escape(user.name) + "</h2><p>" + escape(user.id) +
    " · " + escape(user.department) + " · " + escape(user.email) + "</p>";
  renderTeacherWorkload();
  renderWeek(true);
  element("my-requests").innerHTML = leaveTable(requests, true);
  renderLeavePeriods();
}

function renderTeacherWorkload() {
  const date = element("workload-date").value || dateKey();
  const load = weeklyWorkload(user.key, date);
  element("teacher-stats").innerHTML = cards([
    ["Regular lectures", load.regular], ["Substitute lectures", load.cover],
    ["Weekly lectures", load.total], ["Maximum lectures", user.limit],
    ["Status", load.total > user.limit ? "Limit exceeded" : "Within limit"]
  ]);
}

function renderLeavePeriods() {
  const date = element("leave-date").value;
  const items = date && date >= dateKey() ? classesOn(date).filter(item => item.teacher === user.key) : [];
  const available = items.filter(item => !data.leaves.some(request => request.teacher === user.key &&
    request.date === date && request.status !== "Rejected" && request.items.some(entry => entry.class.key === item.key)));
  element("leave-periods").innerHTML = available.map(item =>
    '<label class="check"><input type="checkbox" name="classes" value="' + item.key + '"> ' +
    timeLabel(item.period) + ' · ' + escape(course(item.course).name) + ' · Section ' +
    escape(item.section) + '</label>').join("") || '<p class="hint">No eligible classes for this date.</p>';
}

function leaveTable(requests, personal = false) {
  const headers = personal ? [] : ["Teacher"];
  headers.push("Leave date", "Affected classes / coverage", "Reason", "Status");
  if (!personal) headers.push("Action");
  const rows = requests.slice().reverse().map(request => {
    const row = personal ? [] : [escape(teacher(request.teacher)?.name || request.name)];
    const details = request.items.map(item => {
      const cover = item.substitute ? " · Covered by " + escape(teacher(item.substitute)?.name || item.substituteName) : "";
      return timeLabel(item.class.period) + " · " + escape(item.subject) + " · Section " +
        escape(item.class.section) + cover;
    }).join("<br>");
    row.push(request.date, details, escape(request.reason), badge(request.status));
    if (!personal) row.push(request.status === "Pending" ? action("Review", "review", "leaves", request.key) : "—");
    return row;
  });
  return table(headers, rows);
}

function renderAvailable() {
  const date = element("available-date").value;
  const period = element("available-period").value;
  const free = date && weekday(date) < 6 ? data.faculty.filter(item => isFree(item.key, date, period)) : [];
  element("available").innerHTML = table(["Faculty", "Department", "Weekly lectures"],
    free.map(item => [escape(item.name), escape(item.department), weeklyWorkload(item.key, date).total]));
}

function renderReview() {
  const request = data.leaves.find(item => item.key === reviewId && item.status === "Pending");
  const panel = element("review");
  panel.hidden = !request;
  if (!request) return;
  let fields = "";
  for (const item of request.items) {
    const record = item.class;
    const options = request.date >= dateKey() ? suggestions(record, request.date) : [];
    fields += '<label>' + timeLabel(record.period) + ' · ' + escape(item.subject) + ' · Section ' +
      escape(record.section) + ' · Room ' + escape(record.room) +
      '<select name="cover" required>' + choices(options.map(item => [
        item.key, item.name + " · " + item.department
      ]), options.length ? "Choose substitute" : "No eligible substitutes") + '</select></label>';
  }
  panel.innerHTML = '<h2>Substitute allocation</h2><p><strong>' + escape(teacher(request.teacher)?.name || request.name) +
    '</strong> · ' + request.date + '</p><p>' + escape(request.reason) +
    '</p><p class="hint">Choose a substitute for each period. Only qualified faculty with a free period are listed.</p>' +
    '<form id="review-form">' + fields + '<div class="actions"><button>Approve and assign</button>' +
    action("Reject", "reject", "leaves", request.key) + '</div></form>';
}

function renderLeaves() {
  for (const status of ["Pending", "Approved", "Rejected"]) {
    element(status.toLowerCase()).innerHTML = leaveTable(data.leaves.filter(item => item.status === status));
  }
  renderReview();
  renderAvailable();
}

// Leave-request workflow: validate, assign substitutes and protect linked records.
function submitLeave(form) {
  const values = new FormData(form);
  const date = values.get("date");
  const reason = values.get("reason").trim();
  const keys = values.getAll("classes").map(Number);
  if (!date || date < dateKey() || !reason || !keys.length) {
    return notify("Choose an eligible date and at least one class, then enter a reason.", true);
  }
  const eligible = classesOn(date).filter(item => item.teacher === user.key && !item.substitute);
  const items = [];
  for (const key of keys) {
    const record = eligible.find(item => item.key === key);
    const alreadyRequested = data.leaves.some(item => item.date === date && item.status === "Pending" &&
      item.items.some(entry => entry.class.key === key));
    if (!record || alreadyRequested) return notify("One of these classes already has a leave request or is unavailable.", true);
    items.push({ class: record, subject: course(record.course).name, substitute: 0 });
  }
  data.leaves.push({ key: data.nextKey++, teacher: user.key, name: user.name, date, reason, items, status: "Pending" });
  form.elements.reason.value = "";
  save("Leave request submitted for " + date + ".");
  renderTeacher();
}

function approveLeave(form) {
  const request = data.leaves.find(item => item.key === reviewId && item.status === "Pending");
  if (!request || request.date < dateKey()) return notify("This request is no longer eligible for approval.", true);
  const picks = new FormData(form).getAll("cover").map(Number);
  for (let i = 0; i < request.items.length; i++) {
    const record = request.items[i].class;
    const eligible = suggestions(record, request.date).some(item => item.key === picks[i]);
    for (let j = 0; j < i; j++) {
      if (picks[j] === picks[i] && request.items[j].class.period === record.period) {
        return notify("A substitute can teach only one class in the same period.", true);
      }
    }
    if (!eligible) return notify("Choose an available substitute for each class.", true);
  }
  for (let i = 0; i < request.items.length; i++) {
    request.items[i].substitute = picks[i];
    request.items[i].substituteName = teacher(picks[i]).name;
  }
  request.status = "Approved";
  reviewId = null;
  save("Leave approved. Substitute coverage added to both timetables.");
  renderAdmin();
}

function activeRequests() {
  return data.leaves.filter(request => request.date >= dateKey() && request.status !== "Rejected");
}

function allocationLocked(key) {
  return activeRequests().some(request => request.items.some(item => item.class.key === key));
}

function sameSlot(item, record) {
  return item.day === record.day && item.period === record.period;
}

function freeRooms(record) {
  return rooms.filter(room => !data.allocations.some(item =>
    item.key !== record.key && sameSlot(item, record) && normalize(item.room) === normalize(room)));
}

// Allocation form logic: only offer rooms that are free in the chosen time slot.
function updateAllocationChoices() {
  const form = element("allocations-form");
  const fields = form.elements;
  const scheduled = fields.day.value !== "" && Number(fields.day.value) >= 0;
  fields.room.disabled = fields.period.disabled = !scheduled;
  fields.room.required = fields.period.required = scheduled;
  const free = scheduled ? freeRooms({
    key: Number(form.dataset.key), day: Number(fields.day.value), period: fields.period.value
  }) : [];
  fillSelect("allocation-room", free.map(room => [room, room]), "Choose a free room");
  element("allocation-preview").textContent = scheduled ? free.length + " rooms available for this period." : "";
}

function saveRecord(type, form) {
  const records = data[type];
  const key = Number(form.dataset.key);
  const record = { key: key || data.nextKey };
  for (const [name, value] of new FormData(form)) record[name] = value.trim();
  if (type === "faculty") {
    if (!record.name || !record.department) return notify("Enter a name and department.", true);
    record.id = record.id.toUpperCase();
    record.limit = Number(record.limit);
    if (records.some(item => item.key !== key && item.id === record.id)) {
      return notify("That faculty ID already exists.", true);
    }
    if (record.password.length < 4) return notify("Enter a demo password with at least four characters.", true);
  } else {
    if (allocationLocked(key)) return notify("This allocation is linked to a current pending or approved leave request.", true);
    for (const field of ["teacher", "course", "semester", "day"]) record[field] = Number(record[field]);
    if (!record.section) return notify("Choose a section or batch.", true);
    if (record.day === -1) {
      if (["Teaching", "Laboratory"].includes(record.responsibility)) return notify("Teaching and laboratory classes need a scheduled day.", true);
      record.room = record.period = "";
    } else {
      if (!periods.includes(record.period) || !freeRooms(record).includes(record.room)) {
        return notify("Choose an available room and period in Block 27.", true);
      }
      const clash = records.some(item => item.key !== key && sameSlot(item, record) &&
        (item.teacher === record.teacher || normalize(item.section) === normalize(record.section)));
      const coverClash = coverage().some(item => item.date >= dateKey() &&
        item.substitute === record.teacher && sameSlot(item, record));
      if (clash || coverClash) return notify("This teacher or section already has a class in this period.", true);
    }
  }
  const index = records.findIndex(item => item.key === key);
  if (index < 0) {
    records.push(record);
    data.nextKey++;
  } else records[index] = { ...records[index], ...record };
  form.reset();
  save(index < 0 ? "Record added." : "Changes saved.");
  renderAdmin();
}

function manageRecord(button) {
  const type = button.dataset.type;
  const key = Number(button.dataset.key);
  const records = data[type];
  const record = records.find(item => item.key === key);
  if (!record) return;
  const form = element(type + "-form");
  if (button.dataset.action === "edit") {
    form.reset();
    form.dataset.key = key;
    for (const field of form.elements) {
      if (field.name && field.name in record) field.value = record[field.name];
    }
    form.querySelector("h2").textContent = "Edit " + (type === "allocations" ? "allocation" : "record");
    form.querySelector("input, select").focus();
    if (type === "allocations") {
      updateAllocationChoices();
      form.elements.room.value = record.room;
    }
    notify("");
    return;
  }
  const linked = data.allocations.filter(item => (type === "faculty" && item.teacher === key) ||
    (type === "allocations" && item.key === key));
  if (linked.some(item => allocationLocked(item.key)) || (type === "faculty" &&
      activeRequests().some(request => request.items.some(item => item.substitute === key)))) {
    return notify("This record is linked to a current pending leave request or approved cover.", true);
  }
  if (!confirm(type === "allocations" ? "Delete this allocation?" : "Delete this record and its linked allocations?")) return;
  data[type] = records.filter(item => item.key !== key);
  if (type !== "allocations") data.allocations = data.allocations.filter(item => !linked.includes(item));
  form.reset();
  save("Record deleted.");
  renderAdmin();
}

// Login, navigation and page visibility controls.
function showPage(id) {
  const pages = user.admin ? adminPages : teacherPages;
  if (!pages[id]) return;
  for (const page of document.querySelectorAll(".page")) page.hidden = page.id !== id;
  for (const button of element("nav").querySelectorAll("button")) {
    button.setAttribute("aria-current", button.dataset.page === id ? "page" : "false");
  }
  element("heading").textContent = pages[id];
  element("heading").focus({ preventScroll: true });
  notify("");
  window.scrollTo(0, 0);
}

function showPortal(admin) {
  element("admin-login").hidden = !admin;
  element("teacher-login").hidden = admin;
  element("admin-tab").setAttribute("aria-pressed", admin);
  element("teacher-tab").setAttribute("aria-pressed", !admin);
  element("login-error").textContent = "";
}

function login(event) {
  event.preventDefault();
  const form = event.target;
  const id = form.elements.user.value.trim();
  const password = form.elements.password.value;
  const admin = form.id === "admin-login";
  if (admin && id.toLowerCase() === "admin" && password === "admin123") user = { admin: true };
  if (!admin) user = data.faculty.find(item => item.id === id.toUpperCase() && item.password === password);
  if (!user) {
    element("login-error").textContent = "Incorrect credentials for this portal.";
    return;
  }
  const pages = user.admin ? adminPages : teacherPages;
  element("nav").innerHTML = Object.keys(pages).map(id =>
    '<button type="button" data-page="' + id + '">' + pages[id] + '</button>').join("");
  element("role").textContent = user.admin ? "Administrator" : user.name;
  element("context").textContent = user.admin ? "Administration" : "Teacher portal";
  element("today").textContent = new Date().toLocaleDateString("en-IN", { dateStyle: "long" });
  for (const id of ["week-date", "available-date", "workload-date", "teacher-week", "leave-date", "report-date"]) element(id).value = dateKey();
  element("leave-date").min = dateKey();
  element("login").hidden = true;
  element("app").hidden = false;
  form.reset();
  if (user.admin) renderAdmin();
  else renderTeacher();
  showPage(user.admin ? "overview" : "personal");
}

// Populate shared select boxes, then attach event handlers after the HTML is ready.
for (const select of document.querySelectorAll(".semesters")) {
  select.innerHTML = choices(semesters.map(item => [item, "Semester " + item]));
}
for (const select of document.querySelectorAll(".days")) {
  const items = days.map((day, index) => [index, day]);
  if (select.id !== "filter-day") items.push([-1, "Unscheduled duty"]);
  select.innerHTML = choices(items, select.id === "filter-day" ? "All days" : "Choose day");
}
for (const select of document.querySelectorAll(".periods")) {
  select.innerHTML = choices(periods.map(period => [period, timeLabel(period)]));
}

for (const role of ["admin", "teacher"]) {
  element(role + "-tab").onclick = () => showPortal(role === "admin");
  element(role + "-login").onsubmit = login;
}
element("logout").addEventListener("click", () => {
  for (const form of element("app").querySelectorAll("form")) form.reset();
  for (const panel of element("app").querySelectorAll(".page")) panel.hidden = true;
  user = reviewId = null;
  element("login").hidden = false;
  element("app").hidden = true;
  showPortal(true);
  element("admin-tab").focus();
});

for (const type of ["faculty", "allocations"]) {
  const form = element(type + "-form");
  const heading = form.querySelector("h2").textContent;
  form.addEventListener("submit", event => {
    event.preventDefault();
    if (user && user.admin) saveRecord(type, form);
  });
  form.addEventListener("reset", () => {
    delete form.dataset.key;
    form.querySelector("h2").textContent = heading;
    if (type === "allocations") setTimeout(updateAllocationChoices, 0);
  });
}

element("allocation-course").addEventListener("change", () => {
  const selected = course(Number(element("allocation-course").value));
  if (!selected) return;
  const fields = element("allocations-form").elements;
  fields.semester.value = selected.semester;
});
element("allocations-form").addEventListener("change", updateAllocationChoices);
element("faculty-search").addEventListener("input", renderFaculty);
for (const [update, ids] of [
  [renderWeek, ["week-date", "filter-teacher", "filter-day", "filter-department"]],
  [renderReports, ["report-date", "report-filter"]],
  [renderAvailable, ["available-date", "available-period"]]
]) {
  for (const id of ids) element(id).addEventListener("change", () => update());
}
element("teacher-week").addEventListener("change", () => { if (user && !user.admin) renderWeek(true); });
element("workload-date").addEventListener("change", renderTeacherWorkload);
element("leave-date").addEventListener("change", () => { if (user && !user.admin) renderLeavePeriods(); });

element("app").addEventListener("submit", event => {
  if (event.target.id === "review-form" || event.target.id === "leave-form") event.preventDefault();
  if (!user) return;
  if (event.target.id === "review-form" && user.admin) approveLeave(event.target);
  if (event.target.id === "leave-form" && !user.admin) submitLeave(event.target);
});
element("app").addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || !user) return;
  if (button.dataset.page) showPage(button.dataset.page);
  if (!user.admin) return;
  switch (button.dataset.action) {
    case "edit":
    case "delete":
      manageRecord(button);
      break;
    case "review":
      if (button.closest("#overview")) showPage("leaves");
      reviewId = Number(button.dataset.key);
      renderReview();
      element("review").scrollIntoView({ block: "nearest" });
      break;
    case "reject": {
      const request = data.leaves.find(item => item.key === reviewId && item.status === "Pending");
      if (!request) break;
      request.status = "Rejected";
      reviewId = null;
      save("Leave request rejected.");
      renderAdmin();
      break;
    }
  }
});
