// Page of one book

function bookPage(id) {
  const book = getBook(id);
  if (!book || book.removed || getUser(book.sellerId).blocked) {
    return notFoundPage('This book is no longer listed.');
  }
  const seller = getUser(book.sellerId);
  const isMine = currentUser && currentUser.id === seller.id;

  let feeRow = '';
  let reportLink = '';
  if (isMine) {
    feeRow = `<dt>You keep</dt><dd>${formatMoney(book.price - getFee(book.price))} after the 5% fee</dd>`;
  } else {
    reportLink = `<a class="quiet" href="#report-listing-${book.id}">${drawIcon('flag')}Report this book</a>`;
  }

  return `
    <div class="stage">
      <div class="wrap">
        <a class="back" href="#browse">${drawIcon('back')}Browse</a>
        <div class="gallery">${drawCover(book)}${makePhotoButtons(book)}</div>
        <div class="info">
          <h1>${escapeHtml(book.title)}</h1>
          <p>${escapeHtml(book.author)}</p>
          <p class="price">${formatMoney(book.price)} ${makeBadge(book.status)}</p>
          <div class="acts">${makeBookButtons(book, isMine)}</div>
        </div>
      </div>
    </div>

    <div class="wrap page">
      <div class="facts">
        <dl>
          <dt>Condition</dt><dd>${escapeHtml(book.cond)}</dd>
          <dt>Edition</dt><dd>${escapeHtml(book.edition)}</dd>
          <dt>Course</dt><dd>${escapeHtml(book.course)}</dd>
          <dt>University</dt><dd>${escapeHtml(book.uni)}</dd>
          <dt>Pickup</dt><dd>${escapeHtml(book.pickup)}, ${getArea(book.pickup)}</dd>
          ${feeRow}
        </dl>
        <aside>${makePersonLink(seller)}${reportLink}</aside>
      </div>
      ${makeSimilarBooks(book)}
    </div>`;
}

function makeBookButtons(book, isMine) {
  if (isMine) {
    return `
      <a class="btn" href="#edit-${book.id}">Edit</a>
      <a class="btn line" href="#mylistings">My books</a>`;
  }
  if (currentUser && currentUser.role === 'admin') {
    return '';
  }

  let html = '';
  if (currentUser && getOpenOrder(book.id, currentUser.id)) {
    html += '<a class="btn" href="#orders">View your order</a>';
  } else if (book.status === 'Available') {
    html += `<button class="btn" onclick="requestBook(${book.id})">Request to buy</button>`;
  }
  html += `<button class="btn line" onclick="chatWithSeller(${book.id})">${drawIcon('chat')}Chat</button>`;
  return html;
}

function makePhotoButtons(book) {
  if (book.photos.length < 2) {
    return '';
  }
  let html = '';
  book.photos.forEach(function (photo, index) {
    html += `
      <button onclick="showPhoto(${book.id}, ${index})" aria-label="Show photo ${index + 1}">
        <img alt="" src="${escapeHtml(photo)}">
      </button>`;
  });
  return `<div class="thumbs">${html}</div>`;
}

function showPhoto(bookId, index) {
  document.querySelector('.gallery .cover img').src = getBook(bookId).photos[index];
}

function makeSimilarBooks(book) {
  const books = getSimilarBooks(book);
  if (books.length === 0) {
    return '';
  }
  return '<h2>More books</h2>' + makeBookGrid(books);
}

// Books of the same course come first, then the nearest ones.
function getSimilarBooks(book) {
  const others = getVisibleBooks().filter((other) => other.id !== book.id && other.status === 'Available');
  others.sort(compareNearest);
  const sameCourse = others.filter((other) => other.course === book.course);
  const otherCourses = others.filter((other) => other.course !== book.course);
  return sameCourse.concat(otherCourses).slice(0, 6);
}
