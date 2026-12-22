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

async function submitReport(event, type, targetId) {
  event.preventDefault();
  const values = readForm(event.target);
  if (showErrors(event.target, findEmptyFields(values, ['reason', 'note']))) {
    return;
  }
  const report = { reporter_id: currentUser.id, reason: values.reason, note: values.note };
  if (type === 'listing') {
    report.book_id = targetId;
  } else {
    report.user_id = targetId;
  }
  if (await save(() => database.from('reports').insert(report))) {
    showMessage('Report sent');
    goTo('browse');
  }
}

// ---------- admin page ----------

function adminPage(tab) {
  let content;
  if (tab === 'users') {
    content = makeUserList();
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
  if (report.bookId) {
    return getUser(getBook(report.bookId).sellerId);
  }
  return getUser(report.userId);
}

function makeReportCard(report) {
  const target = report.bookId ? makeBookRow(getBook(report.bookId)) : makePersonLink(getUser(report.userId));
  const isFinished = report.status === 'Resolved';
  return `
    <article class="report">
      <header>${target}${makeBadge(report.status)}</header>
      <h3>${escapeHtml(report.reason)}</h3>
      <p>${escapeHtml(report.note)}</p>
      <p class="soft">From ${escapeHtml(getUser(report.reporterId).name)}, ${formatDate(report.sentAt)}</p>
      ${isFinished ? `<p><b>${escapeHtml(report.decision)}</b></p>` : makeDecisionForm(report)}
    </article>`;
}

function makeDecisionForm(report) {
  const isBook = report.bookId !== null;
  const user = getReportedUser(report);
  let buttons = '';
  if (isBook && !getBook(report.bookId).removed) {
    buttons += `<button class="btn red" onclick="closeReport(${report.id}, 'remove')">Remove book</button>`;
  }
  if (!user.blocked && user.id !== currentUser.id) {
    const label = isBook ? 'Block seller' : 'Block student';
    buttons += `<button class="btn red" onclick="closeReport(${report.id}, 'block')">${label}</button>`;
  }
  buttons += `<button class="btn line" onclick="closeReport(${report.id}, 'none')">No action</button>`;
  return `
    <div class="field">
      <label for="decision-${report.id}">Decision note</label>
      <input id="decision-${report.id}">
    </div>
    <div class="acts">${buttons}</div>`;
}

// action is 'remove' (the book), 'block' (the student or seller) or 'none'
async function closeReport(reportId, action) {
  const input = document.getElementById('decision-' + reportId);
  const note = input.value.trim();
  if (!note) {
    showMessage('Write a decision note first.');
    input.focus();
    return;
  }
  if (await runAction('close_report', { report: reportId, action: action, decision_note: note })) {
    showMessage('Report closed');
    showPage();
  }
}

// ---------- students ----------

function makeUserList() {
  return `<ul class="rows">${data.users.map(makeUserRow).join('')}</ul>`;
}

function makeUserRow(user) {
  let buttons = '<small>You</small>';
  if (user.id !== currentUser.id) {
    const isAdmin = user.role === 'admin';
    buttons = `
      <span class="acts">
        <button class="btn line" onclick="changeRole(${user.id}, '${isAdmin ? 'student' : 'admin'}')">
          ${isAdmin ? 'Remove admin' : 'Make admin'}
        </button>
        <button class="btn ${user.blocked ? '' : 'line'}" onclick="changeBlocked(${user.id}, ${!user.blocked})">
          ${user.blocked ? 'Unblock' : 'Block'}
        </button>
      </span>`;
  }
  return `
    <li>
      ${makePersonLink(user, escapeHtml(user.email))}
      <small>${user.role === 'admin' ? 'Admin' : escapeHtml(user.uni)}</small>
      ${buttons}
    </li>`;
}

async function changeBlocked(userId, blocked) {
  if (await runAction('set_blocked', { user_id: userId, new_blocked: blocked })) {
    showMessage(blocked ? 'Blocked' : 'Unblocked');
    showPage();
  }
}

async function changeRole(userId, role) {
  if (await runAction('set_role', { user_id: userId, new_role: role })) {
    showMessage(role === 'admin' ? 'This student is now an admin' : 'Admin removed');
    showPage();
  }
}
