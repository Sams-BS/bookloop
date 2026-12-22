// Reports from students, and the admin page

// type is "listing" (a book) or "user" (a student)
function reportPage(type, id) {
  const target = type === 'listing' ? getBook(id) : getUser(id);
  if (!target) {
    return notFoundPage('Nothing to report here.');
  }
  const isBook = type === 'listing';
  return makePage(
    isBook ? 'Report a book' : 'Report a student',
    `
    <form class="panel" novalidate onsubmit="submitReport(event, '${isBook ? 'listing' : 'user'}', ${target.id})">
      ${isBook ? makeBookRow(target) : makePersonLink(target)}
      ${makeSelect('reason', 'What is wrong?', REASONS, '', 'Choose')}
      ${makeField('note', 'Details', '<textarea id="note" name="note"></textarea>')}
      <div class="acts">
        <button class="btn">Send report</button>
        <a class="btn line" href="#${isBook ? 'listing' : 'profile'}-${target.id}">Cancel</a>
      </div>
    </form>`,
    'narrow'
  );
}

function submitReport(event, type, targetId) {
  event.preventDefault();
  const values = readForm(event.target);
  if (showErrors(event.target, findEmptyFields(values, ['reason', 'note']))) {
    return;
  }
  data.reports.push({
    id: getNextId(data.reports),
    by: currentUser.id,
    type: type,
    target: targetId,
    reason: values.reason,
    note: values.note,
    status: 'Pending',
    decision: '',
    at: Date.now()
  });
  saveData();
  showMessage('Report sent');
  goTo('browse');
}

// ---------- admin page ----------

function adminPage(tab) {
  let content;
  if (tab === 'users') {
    content = makeUserList() + makeAddUserForm();
  } else if (tab === 'fees') {
    content = makeFeeList(data.fees);
  } else {
    tab = 'reports';
    content = makeReportList();
  }
  return makePage(
    'Admin',
    `
    <nav class="links">
      ${makeAdminTab('reports', 'Reports', tab)}
      ${makeAdminTab('users', 'Students', tab)}
      ${makeAdminTab('fees', 'Fees', tab)}
    </nav>
    ${content}`,
    'mid'
  );
}

function makeAdminTab(name, label, openTab) {
  return `<a href="#admin-${name}" ${name === openTab ? 'aria-current="page"' : ''}>${label}</a>`;
}

// ---------- reports ----------

function makeReportList() {
  const newestFirst = [...data.reports].reverse();
  const waiting = newestFirst.filter((report) => report.status === 'Pending');
  const finished = newestFirst.filter((report) => report.status === 'Resolved');
  return waiting.concat(finished).map(makeReportCard).join('');
}

// The student a report is about. For a book, that is the seller.
function getReportedUser(report) {
  if (report.type === 'listing') {
    return getUser(getBook(report.target).sellerId);
  }
  return getUser(report.target);
}

function makeReportCard(report) {
  const isBook = report.type === 'listing';
  const target = isBook ? makeBookRow(getBook(report.target)) : makePersonLink(getUser(report.target));
  const isFinished = report.status === 'Resolved';
  return `
    <article class="report">
      <header>${target}${makeBadge(report.status)}</header>
      <h3>${escapeHtml(report.reason)}</h3>
      <p>${escapeHtml(report.note)}</p>
      <p class="soft">From ${escapeHtml(getUser(report.by).name)}, ${formatDate(report.at)}</p>
      ${isFinished ? `<p><b>${escapeHtml(report.decision)}</b></p>` : makeDecisionForm(report)}
    </article>`;
}

function makeDecisionForm(report) {
  const isBook = report.type === 'listing';
  const user = getReportedUser(report);
  let buttons = '';
  if (isBook && !getBook(report.target).removed) {
    buttons += `<button class="btn red" onclick="removeReportedBook(${report.id})">Remove book</button>`;
  }
  if (!user.blocked && user.id !== currentUser.id) {
    const label = isBook ? 'Block seller' : 'Block student';
    buttons += `<button class="btn red" onclick="blockReportedUser(${report.id})">${label}</button>`;
  }
  buttons += `<button class="btn line" onclick="closeReport(${report.id}, 'No action.')">No action</button>`;
  return `
    <div class="field">
      <label for="decision-${report.id}">Decision note</label>
      <input id="decision-${report.id}">
    </div>
    <div class="acts">${buttons}</div>`;
}

// Returns false if the admin forgot to write a note.
function closeReport(reportId, decision) {
  const input = document.getElementById('decision-' + reportId);
  const note = input.value.trim();
  if (!note) {
    showMessage('Write a decision note first.');
    input.focus();
    return false;
  }
  const report = findById(data.reports, reportId);
  report.status = 'Resolved';
  report.decision = decision + ' ' + note;
  saveData();
  showMessage('Report closed');
  showPage();
  return true;
}

function removeReportedBook(reportId) {
  if (closeReport(reportId, 'Book removed.')) {
    const book = getBook(findById(data.reports, reportId).target);
    book.removed = true;
    declineWaitingOrders(book.id);
    saveData();
    showPage();
  }
}

function blockReportedUser(reportId) {
  if (closeReport(reportId, 'Account blocked.')) {
    getReportedUser(findById(data.reports, reportId)).blocked = true;
    saveData();
    showPage();
  }
}

// ---------- students ----------

function makeUserList() {
  let html = '';
  for (const user of data.users) {
    let button = '<small>You</small>';
    if (user.id !== currentUser.id) {
      button = `
        <button class="btn ${user.blocked ? '' : 'line'}" onclick="toggleBlock(${user.id})">
          ${user.blocked ? 'Unblock' : 'Block'}
        </button>`;
    }
    html += `
      <li>
        ${makePersonLink(user, escapeHtml(user.email))}
        <small>${user.role === 'admin' ? 'Admin' : escapeHtml(user.uni)}</small>
        ${button}
      </li>`;
  }
  return `<ul class="rows">${html}</ul>`;
}

function toggleBlock(userId) {
  const user = getUser(userId);
  user.blocked = !user.blocked;
  saveData();
  showMessage(user.blocked ? 'Blocked' : 'Unblocked');
  showPage();
}

function makeAddUserForm() {
  return `
    <h2>Add an account</h2>
    <form class="panel" novalidate onsubmit="submitNewUser(event)">
      ${makeInput('name', 'Full name')}
      ${makeInput('email', 'Email', '', 'type="email"')}
      ${makeInput('password', 'Password, 6 characters or more', '', 'type="password" autocomplete="new-password"')}
      ${makeSelect('role', 'Type', ['Student', 'Admin'], 'Student')}
      <button class="btn">Add account</button>
    </form>`;
}

async function submitNewUser(event) {
  event.preventDefault();
  const form = event.target;
  const values = readForm(form);
  if (showErrors(form, checkNewAccount(values, ['name', 'email', 'password']))) {
    return;
  }
  await addUser(values, values.role === 'Admin' ? 'admin' : 'student');
  showMessage('Account added');
  showPage();
}
