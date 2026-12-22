// Small functions that are used on many pages.

// Makes text safe to put inside HTML, so nobody can add code through a book title.
function escapeHtml(text) {
  return String(text)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function formatMoney(amount) {
  return '৳' + Number(amount).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

// Example: "Fri, 25 Dec, 1:00 pm"
function formatDate(time) {
  return new Date(time).toLocaleString('en-GB', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  });
}

// BookLoop takes 5% of the price when a book is sold.
function getFee(price) {
  return Math.round(price * COMMISSION * 100) / 100;
}

// Shows a short message at the bottom of the screen.
let messageTimer;
function showMessage(text) {
  const box = document.getElementById('toast');
  box.textContent = text;
  box.classList.add('on');
  clearTimeout(messageTimer);
  messageTimer = setTimeout(function () {
    box.classList.remove('on');
  }, 2800);
}

// ---------- building HTML ----------

function makeOptions(list, selected, firstOption) {
  let html = '';
  if (firstOption) {
    html += `<option value="">${firstOption}</option>`;
  }
  for (const item of list) {
    const mark = item === selected ? 'selected' : '';
    html += `<option ${mark}>${escapeHtml(item)}</option>`;
  }
  return html;
}

// A label, a control and an empty place for an error message.
function makeField(id, label, control) {
  return `
    <div class="field">
      <label for="${id}">${label}</label>
      ${control}
      <p class="err" id="${id}-error"></p>
    </div>`;
}

function makeInput(id, label, value, extra) {
  const safeValue = escapeHtml(value || '');
  return makeField(id, label, `<input id="${id}" name="${id}" value="${safeValue}" ${extra || ''}>`);
}

function makeSelect(id, label, list, selected, firstOption) {
  const options = makeOptions(list, selected, firstOption);
  return makeField(id, label, `<select id="${id}" name="${id}">${options}</select>`);
}

function makeBadge(status) {
  return `<span class="badge ${status}">${status}</span>`;
}

function makeStars(rating) {
  return `
    <span class="stars" role="img" aria-label="${rating} out of 5">
      <span style="width: ${rating * 20}%">★★★★★</span>★★★★★
    </span>`;
}

function makePage(title, content, size) {
  return `
    <div class="wrap page ${size || ''}">
      <div class="head"><h1>${title}</h1></div>
      ${content}
    </div>`;
}

function makeEmptyMessage(text, link, linkText) {
  return `
    <div class="empty">
      ${drawPicture('layers')}
      <p>${text}</p>
      <a class="btn" href="${link}">${linkText}</a>
    </div>`;
}

function notFoundPage(text) {
  return makePage('Not found', makeEmptyMessage(text, '#browse', 'Browse books'));
}

// ---------- people ----------

function makeAvatar(user) {
  const words = user.name.replace('Md. ', '').split(' ');
  let letters = words[0].charAt(0);
  if (words[1]) {
    letters += words[1].charAt(0);
  }
  const color = COVER_COLORS[user.id % COVER_COLORS.length];
  return `
    <span class="avatar" style="--bg: ${color.back}; --fg: ${color.text}" aria-hidden="true">
      ${escapeHtml(letters.toUpperCase())}
    </span>`;
}

function makeRating(userId) {
  const reviews = getReviews(userId);
  if (reviews.length === 0) {
    return '<span class="soft">No ratings yet</span>';
  }
  let total = 0;
  for (const review of reviews) {
    total += review.rating;
  }
  const average = Math.round((total / reviews.length) * 10) / 10;
  return `${makeStars(average)} ${average} <span class="soft">(${reviews.length})</span>`;
}

// The small line under the name is the rating, unless another text is given.
function makePersonLink(user, smallText) {
  return `
    <a class="person" href="#profile-${user.id}">
      ${makeAvatar(user)}
      <span>
        <b>${escapeHtml(user.name)}</b>
        <small>${smallText || makeRating(user.id)}</small>
      </span>
    </a>`;
}

// ---------- books ----------

function bookCardContent(book) {
  let html = `
    ${drawCover(book)}
    <b>${escapeHtml(shortTitle(book.title))}</b>
    <small>${escapeHtml(book.cond)}, ${escapeHtml(book.edition)} edition</small>
    <small class="place">${drawIcon('pin')}${escapeHtml(book.pickup)}</small>
    <span class="cost">${formatMoney(book.price)}</span>`;
  if (book.status !== 'Available') {
    html += makeBadge(book.status);
  }
  return html;
}

function makeBookCard(book) {
  return `<a class="book" href="#listing-${book.id}">${bookCardContent(book)}</a>`;
}

function makeBookGrid(books) {
  return `<div class="books">${books.map(makeBookCard).join('')}</div>`;
}

// A small book used in lists. The price can be different from the asking price.
function makeBookRow(book, price) {
  return `
    <a class="mini" href="#listing-${book.id}">
      ${drawCover(book)}
      <span>
        <b>${escapeHtml(book.title)}</b>
        <small>${formatMoney(price || book.price)}</small>
      </span>
    </a>`;
}

// ---------- forms ----------

// Reads all fields of a form into one object, for example { title: 'Digital Design', price: '500' }.
function readForm(form) {
  const values = {};
  for (const [name, value] of new FormData(form)) {
    if (name === 'password') {
      values[name] = value;
    } else {
      values[name] = String(value).trim();
    }
  }
  return values;
}

// Returns an error for every field that was left empty.
function findEmptyFields(values, names) {
  const errors = {};
  for (const name of names) {
    if (!values[name]) {
      errors[name] = 'Fill this in.';
    }
  }
  return errors;
}

// Writes the errors under the fields. Returns true if there was any error.
function showErrors(form, errors) {
  for (const oldError of form.querySelectorAll('.err')) {
    oldError.textContent = '';
  }
  for (const field of form.querySelectorAll('[aria-invalid]')) {
    field.removeAttribute('aria-invalid');
  }

  const names = Object.keys(errors);
  for (const name of names) {
    document.getElementById(name + '-error').textContent = errors[name];
    const field = document.getElementById(name);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', name + '-error');
  }
  const firstWrongField = form.querySelector('[aria-invalid]');
  if (firstWrongField) {
    firstWrongField.focus();
  }
  return names.length > 0;
}
