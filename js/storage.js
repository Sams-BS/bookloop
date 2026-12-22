// Saves and reads the data. Everything is kept in localStorage, so there is no server.

const DATA_KEY = 'bookloop.data';
const USER_KEY = 'bookloop.user';
const DEMO_PASSWORD = 'demo1234';

let data = loadData();
let currentUser = null; // null means nobody is logged in

function loadData() {
  try {
    const saved = JSON.parse(localStorage.getItem(DATA_KEY));
    if (saved && saved.version === 1) {
      return saved;
    }
  } catch (error) {
    console.log('Saved data could not be read, using the sample data.');
  }
  return getSampleData();
}

// Returns false when the browser has no space left (localStorage holds about 5 MB).
function saveData() {
  try {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
    return true;
  } catch (error) {
    showMessage('This browser is out of space. Try fewer photos.');
    return false;
  }
}

// ---------- login ----------

// sessionStorage is different for each tab, so two tabs can be two students.
// localStorage remembers the last user for the next visit.
function setCurrentUser(user) {
  currentUser = user;
  const value = user ? String(user.id) : 'none';
  try {
    sessionStorage.setItem(USER_KEY, value);
    localStorage.setItem(USER_KEY, value);
  } catch (error) {
    console.log('The login could not be remembered.');
  }
}

function loadCurrentUser() {
  let savedId = null;
  try {
    savedId = sessionStorage.getItem(USER_KEY) || localStorage.getItem(USER_KEY);
  } catch (error) {
    console.log('No saved login.');
  }
  const user = getUser(savedId);
  currentUser = user && !user.blocked ? user : null;
}

// Turns a password into a hash, so the real password is never saved.
async function hashPassword(email, password) {
  const text = 'bookloop:' + email.toLowerCase() + ':' + password;
  const bytes = new TextEncoder().encode(text);
  const result = await crypto.subtle.digest('SHA-256', bytes);
  let hash = '';
  for (const byte of new Uint8Array(result)) {
    hash += byte.toString(16).padStart(2, '0');
  }
  return hash;
}

async function isPasswordCorrect(user, password) {
  if (user.demo) {
    return password === DEMO_PASSWORD;
  }
  return user.hash === (await hashPassword(user.email, password));
}

// ---------- finding things ----------

function findById(list, id) {
  return list.find((item) => item.id === Number(id));
}

function getUser(id) {
  return findById(data.users, id);
}

function getBook(id) {
  return findById(data.listings, id);
}

function getChat(id) {
  return findById(data.chats, id);
}

function getOrder(id) {
  return findById(data.orders, id);
}

function getNextId(list) {
  let biggest = 0;
  for (const item of list) {
    if (item.id > biggest) {
      biggest = item.id;
    }
  }
  return biggest + 1;
}

function findUserByEmail(email) {
  return data.users.find((user) => user.email.toLowerCase() === email.toLowerCase());
}

// Books that everyone can see: not deleted, and the seller is not blocked.
function getVisibleBooks() {
  return data.listings.filter((book) => !book.removed && !getUser(book.sellerId).blocked);
}

function getBooksOf(userId) {
  return data.listings.filter((book) => !book.removed && book.sellerId === userId);
}

function getArea(placeName) {
  const place = LOCATIONS.find((location) => location.name === placeName);
  return place ? place.area : '';
}

// The request or accepted order that a buyer still has open for a book.
function getOpenOrder(bookId, buyerId) {
  return data.orders.find(
    (order) =>
      order.listingId === bookId &&
      order.buyerId === buyerId &&
      (order.status === 'Pending' || order.status === 'Accepted')
  );
}

// All reviews that other students wrote about this student.
function getReviews(userId) {
  const reviews = [];
  for (const order of data.orders) {
    let writerId = null;
    if (order.buyerId === userId) {
      writerId = order.sellerId;
    } else if (order.sellerId === userId) {
      writerId = order.buyerId;
    }
    const review = order.reviews[writerId];
    if (review) {
      reviews.push({ writerId: writerId, rating: review.rating, comment: review.comment });
    }
  }
  return reviews;
}
