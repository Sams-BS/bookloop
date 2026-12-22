// Selling: add a book, edit a book and the "My books" list

let formPhotos = []; // photos of the book in the open form
let bookToDelete = null; // id of the book waiting for a delete confirmation

// Used for a new book (no id) and for editing (with id).
function sellPage(id) {
  let book = { uni: currentUser.uni };
  if (id) {
    book = getBook(id);
    if (!book || book.removed || book.sellerId !== currentUser.id) {
      return notFoundPage('You can only edit your own books.');
    }
  }
  const courseNames = COURSES.map((course) => course.name);
  const placeNames = LOCATIONS.map((location) => location.name);

  return makePage(
    id ? 'Edit book' : 'Sell a book',
    `
    <div class="sell">
      <form class="panel" id="book-form" novalidate oninput="updatePreview()"
        onsubmit="saveBook(event, ${id ? book.id : 0})">
        ${makeInput('title', 'Title', book.title)}
        ${makeInput('author', 'Author', book.author)}
        <div class="two">
          ${makeInput('edition', 'Edition', book.edition, 'placeholder="4th"')}
          ${makeSelect('cond', 'Condition', CONDITIONS, book.cond, 'Choose')}
        </div>
        ${makeSelect('course', 'Course', courseNames, book.course, 'Choose')}
        <div class="two">
          ${makeSelect('uni', 'University', UNIVERSITIES, book.uni, 'Choose')}
          ${makeSelect('pickup', 'Pickup point', placeNames, book.pickup, 'Choose')}
        </div>
        ${makeInput('price', 'Price in taka', book.price, 'type="number" min="1"')}
        <p class="hint" id="you-keep">${getKeepText(book.price)}</p>
        <div class="field">
          <label class="drop" for="photos">${drawIcon('camera')}Add photos</label>
          <input class="sr" id="photos" type="file" accept="image/*" multiple onchange="addPhotos(this)">
          <div class="thumbs" id="photo-list">${makePhotoList()}</div>
        </div>
        <div class="acts">
          <button class="btn">${id ? 'Save changes' : 'List this book'}</button>
          <a class="btn line" href="#mylistings">Cancel</a>
        </div>
      </form>
      <div class="live" id="preview">${makePreview(book)}</div>
    </div>`
  );
}

function getKeepText(price) {
  if (price > 0) {
    return `You keep ${formatMoney(price - getFee(price))} after the 5% fee.`;
  }
  return 'Listing is free.';
}

// ---------- live preview ----------

function makePreview(values) {
  const book = {
    id: values.id || getNextId(data.listings),
    title: values.title || 'Your book',
    author: values.author || '',
    edition: values.edition || '1st',
    course: values.course,
    cond: values.cond || 'Good',
    price: Number(values.price) || 0,
    pickup: values.pickup || LOCATIONS[0].name,
    photos: formPhotos,
    status: 'Available'
  };
  return `<div class="book">${bookCardContent(book)}</div>`;
}

function updatePreview() {
  const values = readForm(document.getElementById('book-form'));
  document.getElementById('preview').innerHTML = makePreview(values);
  document.getElementById('you-keep').textContent = getKeepText(values.price);
}

// ---------- photos ----------

function makePhotoList() {
  let html = '';
  formPhotos.forEach(function (photo, index) {
    html += `
      <div>
        <img alt="Photo ${index + 1}" src="${escapeHtml(photo)}">
        <button type="button" onclick="deletePhoto(${index})" aria-label="Remove photo ${index + 1}">×</button>
      </div>`;
  });
  return html;
}

function updatePhotos() {
  document.getElementById('photo-list').innerHTML = makePhotoList();
  updatePreview();
}

function deletePhoto(index) {
  formPhotos.splice(index, 1);
  updatePhotos();
}

async function addPhotos(input) {
  for (const file of input.files) {
    if (formPhotos.length === 4) {
      showMessage('Four photos at most.');
      break;
    }
    try {
      formPhotos.push(await makePhotoSmall(file));
    } catch (error) {
      showMessage('That file is not a photo.');
    }
  }
  input.value = '';
  updatePhotos();
}

// Phone photos are too big for localStorage, so they are resized to 640 pixels.
async function makePhotoSmall(file) {
  const image = await createImageBitmap(file);
  const scale = Math.min(1, 640 / Math.max(image.width, image.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
  return canvas.toDataURL('image/jpeg', 0.75);
}

// ---------- saving ----------

function saveBook(event, id) {
  event.preventDefault();
  const values = readForm(event.target);
  const errors = findEmptyFields(values, [
    'title',
    'author',
    'edition',
    'cond',
    'course',
    'uni',
    'pickup',
    'price'
  ]);
  if (values.price && !(Number(values.price) > 0)) {
    errors.price = 'Enter a price above 0.';
  }
  if (showErrors(event.target, errors)) {
    return;
  }

  let book;
  if (id) {
    book = getBook(id);
  } else {
    book = {
      id: getNextId(data.listings),
      sellerId: currentUser.id,
      status: 'Available',
      removed: false,
      added: Date.now()
    };
    data.listings.push(book);
  }
  book.title = values.title;
  book.author = values.author;
  book.edition = values.edition;
  book.cond = values.cond;
  book.course = values.course;
  book.uni = values.uni;
  book.pickup = values.pickup;
  book.price = Number(values.price);
  book.photos = [...formPhotos];

  if (saveData()) {
    showMessage(id ? 'Changes saved' : 'Your book is listed');
    goTo('mylistings');
  } else {
    // Go back to the last saved data. The form stays open.
    data = loadData();
    loadCurrentUser();
  }
}

// ---------- my books ----------

function myBooksPage() {
  const books = getBooksOf(currentUser.id);
  if (books.length === 0) {
    return makePage('My books', makeEmptyMessage('Your shelf is empty.', '#sell', 'Sell a book'));
  }
  return makePage(
    'My books',
    `
    <ul class="rows">${books.map(makeMyBookRow).join('')}</ul>
    <a class="btn" href="#sell">Sell a book</a>`
  );
}

function makeMyBookRow(book) {
  let buttons = `
    <a class="btn line" href="#edit-${book.id}">Edit</a>
    <button class="btn line" onclick="askToDelete(${book.id})">Delete</button>`;
  if (bookToDelete === book.id) {
    buttons = `
      <button class="btn red" onclick="deleteBook(${book.id})">Delete</button>
      <button class="btn line" onclick="askToDelete(null)">Keep</button>`;
  }
  return `
    <li>
      ${makeBookRow(book)}
      <select aria-label="Status of ${escapeHtml(book.title)}" onchange="changeStatus(${book.id}, this.value)">
        ${makeOptions(STATUSES, book.status)}
      </select>
      <span class="acts">${buttons}</span>
    </li>`;
}

function changeStatus(bookId, status) {
  getBook(bookId).status = status;
  saveData();
  showMessage('Marked as ' + status.toLowerCase());
}

function askToDelete(bookId) {
  bookToDelete = bookId;
  showPage();
}

function deleteBook(bookId) {
  bookToDelete = null;
  const orders = data.orders.filter((order) => order.listingId === bookId);

  if (orders.some((order) => order.status === 'Accepted')) {
    showMessage('Finish the open order for this book first.');
  } else {
    getBook(bookId).removed = true;
    declineWaitingOrders(bookId);
    saveData();
    showMessage('Book deleted');
  }
  showPage();
}
