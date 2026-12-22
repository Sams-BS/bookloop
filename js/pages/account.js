// Login, registration and profiles

let pageAfterLogin = ''; // where to go after logging in

function loginPage() {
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
      </div>
    </div>`;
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

// Runs after a login or a registration that worked.
async function finishLogin(message) {
  await loadData();
  if (!currentUser) {
    await database.auth.signOut();
    showMessage('This account is blocked.');
    return;
  }
  startLiveUpdates();
  showMessage(message);
  let nextPage = pageAfterLogin;
  if (!nextPage) {
    nextPage = currentUser.role === 'admin' ? 'admin' : 'browse';
  }
  pageAfterLogin = '';
  goTo(nextPage);
}

async function submitLogin(event) {
  event.preventDefault();
  const form = event.target;
  const values = readForm(form);
  if (showErrors(form, findEmptyFields(values, ['email', 'password']))) {
    return;
  }
  const button = form.querySelector('.btn');
  button.disabled = true; // so a double click does not send the form twice
  const answer = await database.auth.signInWithPassword({
    email: values.email,
    password: values.password
  });
  button.disabled = false;
  if (answer.error) {
    showErrors(form, { password: getLoginErrorText(answer.error) });
    return;
  }
  await finishLogin('Welcome back');
}

function getLoginErrorText(error) {
  if (error.code === 'invalid_credentials') {
    return 'Email or password is wrong.';
  }
  if (error.code === 'email_not_confirmed') {
    return 'Open the link in the email we sent you first.';
  }
  return getErrorText(error);
}

async function logout() {
  await database.auth.signOut();
  await loadData();
  showMessage('Logged out');
  goTo('home');
}

// ---------- new accounts ----------

function checkNewAccount(values) {
  const errors = findEmptyFields(values, ['name', 'email', 'password', 'uni', 'dept']);
  const emailPattern = /^\S+@\S+\.\S+$/;
  if (values.email && !emailPattern.test(values.email)) {
    errors.email = 'Enter a full email address.';
  }
  if (values.password && values.password.length < 6) {
    errors.password = 'Use 6 characters or more.';
  }
  return errors;
}

async function submitRegister(event) {
  event.preventDefault();
  const form = event.target;
  const values = readForm(form);
  if (showErrors(form, checkNewAccount(values))) {
    return;
  }

  const button = form.querySelector('.btn');
  button.disabled = true;

  // The database makes the profile from these values (see create_profile in 1-setup.sql).
  const answer = await database.auth.signUp({
    email: values.email,
    password: values.password,
    options: {
      data: { name: values.name, uni: values.uni, dept: values.dept, area: values.area },
      emailRedirectTo: window.location.origin + window.location.pathname
    }
  });
  button.disabled = false;

  if (answer.error) {
    if (answer.error.code === 'user_already_exists') {
      showErrors(form, { email: 'This email already has an account.' });
    } else if (answer.error.code === 'weak_password') {
      showErrors(form, { password: answer.error.message });
    } else {
      showErrors(form, { email: getErrorText(answer.error) });
    }
  } else if (answer.data.session) {
    await finishLogin('Welcome to BookLoop');
  } else {
    // Only when "Confirm email" is on in Supabase.
    showMessage('Check your email and open the link.');
    goTo('login');
  }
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

async function saveProfile(event) {
  event.preventDefault();
  const values = readForm(event.target);
  if (showErrors(event.target, findEmptyFields(values, ['name', 'dept']))) {
    return;
  }
  const profile = { name: values.name, dept: values.dept, area: values.area };
  if (values.uni) {
    profile.uni = values.uni;
  }
  if (await save(() => database.from('profiles').update(profile).eq('id', currentUser.id))) {
    showMessage('Profile saved');
    goTo('profile');
  }
}
