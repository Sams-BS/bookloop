// Talks to the online database (Supabase).
//
// Reading: loadData() copies everything this student may see into "data",
//          and the pages are drawn from "data".
// Writing: runAction() calls a function in the database, then loads the data again.
//          The database checks if the student is allowed to do it (see database/1-setup.sql).

const PHOTO_BUCKET = 'book-photos';

const database = supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
  auth: { flowType: 'pkce' }
});

let data = { users: [], books: [], chats: [], orders: [], reviews: [], fees: [], reports: [] };
let currentUser = null; // null means nobody is logged in

// ---------- reading ----------

// Reads a whole table. Supabase sends at most 1000 rows at a time.
async function readTable(table, columns) {
  const pageSize = 1000;
  let allRows = [];
  let rows = [];
  do {
    const answer = await database
      .from(table)
      .select(columns)
      .order('id')
      .range(allRows.length, allRows.length + pageSize - 1);
    if (answer.error) {
      throw answer.error;
    }
    rows = answer.data;
    allRows = allRows.concat(rows);
  } while (rows.length === pageSize);
  return allRows;
}

async function readReviews() {
  const answer = await database.from('reviews').select('*').order('order_id').limit(1000);
  if (answer.error) {
    throw answer.error;
  }
  return answer.data;
}

async function readContacts() {
  const answer = await database.from('contacts').select('*');
  if (answer.error) {
    throw answer.error;
  }
  return answer.data;
}

// Returns the profile id of the logged in student, or null.
async function readMyId() {
  const answer = await database.rpc('my_id');
  if (answer.error) {
    throw answer.error;
  }
  return answer.data;
}

// Loads run one after another, so an old answer can never replace a newer one.
let lastLoad = Promise.resolve();

function loadData() {
  lastLoad = lastLoad.then(readEverything, readEverything);
  return lastLoad;
}

async function readEverything() {
  const session = await getSession();
  const [users, books, reviews] = await Promise.all([
    readTable('profiles', 'id, name, uni, dept, area, role, blocked'),
    readTable('books', '*'),
    readReviews()
  ]);
  const newData = { users: users, books: books.map(makeBook), reviews: reviews.map(makeReview) };

  let myId = null;
  let privateRows = [[], [], [], [], [], []];
  if (session) {
    myId = await readMyId();
    privateRows = await Promise.all([
      readTable('chats', '*'),
      readTable('messages', '*'),
      readTable('orders', '*'),
      readTable('fees', '*'),
      readTable('reports', '*'),
      readContacts()
    ]);
  }
  const [chats, messages, orders, fees, reports, contacts] = privateRows;
  newData.chats = chats.map((row) => makeChat(row, messages));
  newData.orders = orders.map(makeOrder);
  newData.fees = fees.map(makeFee);
  newData.reports = reports.map(makeReport);
  for (const contact of contacts) {
    findById(newData.users, contact.user_id).email = contact.email;
  }

  data = newData;
  currentUser = myId ? getUser(myId) : null;
}

async function getSession() {
  const answer = await database.auth.getSession();
  return answer.data.session;
}

// ---------- database rows to objects ----------
// The database writes names like seller_id. The pages use names like sellerId.

function makeBook(row) {
  return {
    id: row.id,
    sellerId: row.seller_id,
    title: row.title,
    author: row.author,
    edition: row.edition,
    course: row.course,
    cond: row.condition,
    price: row.price,
    uni: row.uni,
    pickup: row.pickup,
    photos: row.photos.map(getPhotoAddress),
    status: row.status,
    removed: row.removed,
    added: new Date(row.created_at).getTime()
  };
}

function makeChat(row, allMessages) {
  const chat = {
    id: row.id,
    bookId: row.book_id,
    buyerId: row.buyer_id,
    sellerId: row.seller_id,
    confirm: { buyer: row.buyer_confirmed, seller: row.seller_confirmed },
    seen: { buyer: row.buyer_seen, seller: row.seller_seen },
    agreedPrice: row.agreed_price,
    pickup: null,
    messages: allMessages.filter((message) => message.chat_id === row.id).map(makeMessage)
  };
  if (row.pickup_time) {
    chat.pickup = { place: row.pickup_place, time: row.pickup_time };
  }
  return chat;
}

function makeMessage(row) {
  return {
    id: row.id,
    from: row.sender_id,
    type: row.type, // text, offer or pickup
    text: row.text,
    price: row.price,
    place: row.pickup_place,
    time: row.pickup_time,
    state: row.state, // pending, accepted or rejected
    sentAt: new Date(row.created_at).getTime()
  };
}

function makeOrder(row) {
  return {
    id: row.id,
    bookId: row.book_id,
    buyerId: row.buyer_id,
    sellerId: row.seller_id,
    status: row.status,
    price: row.price,
    done: { buyer: row.buyer_done, seller: row.seller_done },
    sentAt: new Date(row.created_at).getTime()
  };
}

function makeReview(row) {
  return {
    orderId: row.order_id,
    writerId: row.writer_id,
    aboutId: row.about_id,
    rating: row.rating,
    comment: row.comment
  };
}

function makeFee(row) {
  return {
    id: row.id,
    orderId: row.order_id,
    amount: Number(row.amount),
    status: row.status,
    method: row.method,
    ref: row.ref
  };
}

function makeReport(row) {
  return {
    id: row.id,
    reporterId: row.reporter_id,
    bookId: row.book_id,
    userId: row.user_id,
    reason: row.reason,
    note: row.note,
    status: row.status,
    decision: row.decision,
    sentAt: new Date(row.created_at).getTime()
  };
}

// ---------- writing ----------

// True while something is being saved, so a double click does not send it twice.
let isSaving = false;

// Runs one database request and loads the new data. Returns true if it worked.
// "request" is a function, for example: () => database.rpc('accept_order', { order_id: 5 })
async function save(request) {
  if (isSaving) {
    showMessage('Still saving. Try again in a moment.');
    return false;
  }
  isSaving = true;
  document.body.classList.add('saving');
  try {
    const answer = await request();
    if (answer.error) {
      throw answer.error;
    }
    await loadData();
    return true;
  } catch (error) {
    showMessage(getErrorText(error));
    return false;
  } finally {
    isSaving = false;
    document.body.classList.remove('saving');
  }
}

// Calls one of the functions from database/1-setup.sql.
function runAction(name, values) {
  return save(() => database.rpc(name, values));
}

function getErrorText(error) {
  if (String(error.message).includes('fetch')) {
    return 'No connection. Check your internet and try again.';
  }
  return error.message || 'Something went wrong. Try again.';
}

// ---------- photos ----------

function getPhotoAddress(path) {
  return database.storage.from(PHOTO_BUCKET).getPublicUrl(path).data.publicUrl;
}

function getPhotoPath(address) {
  return address.split('/' + PHOTO_BUCKET + '/')[1];
}

// Sends a new photo to Supabase and returns its path, like "user-id/photo-id.jpg".
async function uploadPhoto(photo) {
  const session = await getSession();
  if (!session) {
    throw new Error('Log in first.');
  }
  const path = session.user.id + '/' + crypto.randomUUID() + '.jpg';
  const file = await (await fetch(photo)).blob();
  const answer = await database.storage.from(PHOTO_BUCKET).upload(path, file, { contentType: 'image/jpeg' });
  if (answer.error) {
    throw answer.error;
  }
  return path;
}

// ---------- finding things ----------

function findById(list, id) {
  return list.find((item) => item.id === Number(id));
}

function getUser(id) {
  return findById(data.users, id);
}

function getBook(id) {
  return findById(data.books, id);
}

function getChat(id) {
  return findById(data.chats, id);
}

function getOrder(id) {
  return findById(data.orders, id);
}

// Books that everyone can see: not deleted, and the seller is not blocked.
function getVisibleBooks() {
  return data.books.filter((book) => !book.removed && !getUser(book.sellerId).blocked);
}

function getBooksOf(userId) {
  return data.books.filter((book) => !book.removed && book.sellerId === userId);
}

function getArea(placeName) {
  const place = LOCATIONS.find((location) => location.name === placeName);
  return place ? place.area : '';
}

// The request or accepted order that a buyer still has open for a book.
function getOpenOrder(bookId, buyerId) {
  return data.orders.find(
    (order) =>
      order.bookId === bookId &&
      order.buyerId === buyerId &&
      (order.status === 'Pending' || order.status === 'Accepted')
  );
}

// All reviews that other students wrote about this student.
function getReviews(userId) {
  return data.reviews.filter((review) => review.aboutId === userId);
}
