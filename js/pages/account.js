// Login, registration and profiles

let pageAfterLogin = ''; // where to go after logging in

function loginPage() {
  const demoUsers = data.users.filter((user) => user.demo);
  return `
    <div class="auth">
      <div class="wrap">
        <form class="panel" novalidate onsubmit="submitLogin(event)">
          <h1>Log in</h1>
          ${makeInput('email', 'Email', '', 'type="email" autocomplete="email"')}
          ${makeInput('password', 'Password', '', 'type="password" autocomplete="current-password"')}
          <button class="btn">Log in</button>
          <p>New here? <a href="#register">Create an account</a></p>
        </form>
        <div class="demo">
          <h2>Or try it as</h2>
          ${demoUsers.map(makeDemoButton).join('')}
        </div>
      </div>
    </div>`;
}

function makeDemoButton(user) {
  return `
    <button onclick="loginAsDemo(${user.id})" ${user.blocked ? 'disabled' : ''}>
      ${makeAvatar(user)}<b>${escapeHtml(user.name)}</b>
    </button>`;
}

function registerPage() {
  return `
    <div class="auth">
      <div class="wrap">
        <form class="panel" novalidate onsubmit="submitRegister(event)">
          <h1>Create an account</h1>
          ${makeInput('name', 'Full name', '', 'autocomplete="name"')}
          ${makeInput('email', 'Email', '', 'type="email" autocomplete="email"')}
          ${makeInput('password', 'Password, 6 characters or more', '', 'type="password" autocomplete="new-password"')}
          ${makeSelect('uni', 'University', UNIVERSITIES, '', 'Choose')}
          <div class="two">
            ${makeInput('dept', 'Department', '', 'placeholder="CSE"')}
            ${makeSelect('area', 'Your area', AREAS, '', 'Not set')}
          </div>
          <button class="btn">Create account</button>
          <p>Already joined? <a href="#login">Log in</a></p>
        </form>
      </div>
    </div>`;
}

// ---------- logging in and out ----------

function finishLogin(user, message) {
  setCurrentUser(user);
  showMessage(message);
  let nextPage = pageAfterLogin;
  if (!nextPage) {
    nextPage = user.role === 'admin' ? 'admin' : 'browse';
  }
  pageAfterLogin = '';
  goTo(nextPage);
}

function loginAsDemo(userId) {
  const user = getUser(userId);
  finishLogin(user, 'Hi, ' + user.name);
}

async function submitLogin(event) {
  event.preventDefault();
  const form = event.target;
  const values = readForm(form);
  if (showErrors(form, findEmptyFields(values, ['email', 'password']))) {
    return;
  }
  const user = findUserByEmail(values.email);
  if (!user || !(await isPasswordCorrect(user, values.password))) {
    showErrors(form, { password: 'Email or password is wrong.' });
  } else if (user.blocked) {
    showErrors(form, { email: 'This account is blocked.' });
  } else {
    finishLogin(user, 'Hi, ' + user.name);
  }
}

function logout() {
  setCurrentUser(null);
  showMessage('Logged out');
  goTo('home');
}

// ---------- new accounts ----------

// Checks the fields of a new account. The admin page uses this too.
function checkNewAccount(values, neededFields) {
  const errors = findEmptyFields(values, neededFields);
  const emailPattern = /^\S+@\S+\.\S+$/;
  if (values.email && !emailPattern.test(values.email)) {
    errors.email = 'Enter a full email address.';
  } else if (values.email && findUserByEmail(values.email)) {
    errors.email = 'This email already has an account.';
  }
  if (values.password && values.password.length < 6) {
    errors.password = 'Use 6 characters or more.';
  }
  return errors;
}

async function addUser(values, role) {
  const user = {
    id: getNextId(data.users),
    name: values.name,
    email: values.email,
    hash: await hashPassword(values.email, values.password),
    uni: values.uni || UNIVERSITIES[0],
    dept: values.dept || 'Not set',
    area: values.area || '',
    role: role,
    blocked: false
  };
  data.users.push(user);
  saveData();
  return user;
}

async function submitRegister(event) {
  event.preventDefault();
  const form = event.target;
  const values = readForm(form);
  const errors = checkNewAccount(values, ['name', 'email', 'password', 'uni', 'dept']);
  if (showErrors(form, errors)) {
    return;
  }
  const user = await addUser(values, 'student');
  finishLogin(user, 'Welcome to BookLoop');
}

// ---------- profile ----------

function profilePage(id) {
  const user = id ? getUser(id) : currentUser;
  if (!user) {
    return notFoundPage('Student not found.');
  }
  const isMe = currentUser && currentUser.id === user.id;

  let buttons = `<a class="quiet" href="#report-user-${user.id}">${drawIcon('flag')}Report</a>`;
  let links = '';
  if (isMe) {
    buttons = `
      <a class="btn" href="#editprofile">Edit profile</a>
      <button class="btn line" onclick="logout()">Log out</button>`;
    links = `
      <nav class="links">
        <a href="#mylistings">My books</a>
        <a href="#orders">Orders</a>
        <a href="#fees">Fees</a>
        ${user.role === 'admin' ? '<a href="#admin">Admin</a>' : ''}
      </nav>`;
  }

  return `
    <div class="banner">
      <div class="wrap">
        ${makeAvatar(user)}
        <div>
          <h1>${escapeHtml(user.name)}</h1>
          <p>${escapeHtml(user.dept)}, ${escapeHtml(user.uni)}</p>
          <p>${makeRating(user.id)}</p>
        </div>
        <div class="acts">${buttons}</div>
      </div>
    </div>
    <div class="wrap page">
      ${links}
      ${user.role === 'admin' ? '' : makeProfileBooks(user) + makeProfileReviews(user)}
    </div>`;
}

function makeProfileBooks(user) {
  const books = user.blocked ? [] : getBooksOf(user.id);
  if (books.length === 0) {
    return '<h2>Books</h2><p class="soft">Nothing listed right now.</p>';
  }
  return '<h2>Books</h2>' + makeBookGrid(books);
}

function makeProfileReviews(user) {
  const reviews = getReviews(user.id);
  if (reviews.length === 0) {
    return '<h2>Reviews</h2><p class="soft">No reviews yet.</p>';
  }
  let html = '';
  for (const review of reviews) {
    html += `
      <blockquote>
        ${makeStars(review.rating)}
        <p>${escapeHtml(review.comment || 'No comment')}</p>
        <footer>${escapeHtml(getUser(review.writerId).name)}</footer>
      </blockquote>`;
  }
  return `<h2>Reviews</h2><div class="reviews">${html}</div>`;
}

function editProfilePage() {
  return makePage(
    'Edit profile',
    `
    <form class="panel" novalidate onsubmit="saveProfile(event)">
      ${makeInput('name', 'Full name', currentUser.name)}
      ${currentUser.role === 'admin' ? '' : makeSelect('uni', 'University', UNIVERSITIES, currentUser.uni)}
      <div class="two">
        ${makeInput('dept', 'Department', currentUser.dept)}
        ${makeSelect('area', 'Your area', AREAS, currentUser.area, 'Not set')}
      </div>
      <div class="acts">
        <button class="btn">Save profile</button>
        <a class="btn line" href="#profile">Cancel</a>
      </div>
    </form>`,
    'narrow'
  );
}

function saveProfile(event) {
  event.preventDefault();
  const values = readForm(event.target);
  if (showErrors(event.target, findEmptyFields(values, ['name', 'dept']))) {
    return;
  }
  currentUser.name = values.name;
  currentUser.dept = values.dept;
  currentUser.area = values.area;
  if (values.uni) {
    currentUser.uni = values.uni;
  }
  saveData();
  showMessage('Profile saved');
  goTo('profile');
}
