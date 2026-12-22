// Starts the site and decides which page to show.
//
// The address looks like #listing-5. The first part is the page name
// and the parts after it are sent to the page function.

const PAGES = {
  home: homePage,
  browse: browsePage,
  listing: bookPage,
  login: loginPage,
  register: registerPage,
  profile: profilePage,
  editprofile: editProfilePage,
  sell: sellPage,
  edit: sellPage,
  mylistings: myBooksPage,
  chats: chatsPage,
  chat: chatPage,
  orders: ordersPage,
  fees: feesPage,
  report: reportPage,
  admin: adminPage
};

const LOGIN_NEEDED = [
  'editprofile',
  'sell',
  'edit',
  'mylistings',
  'chats',
  'chat',
  'orders',
  'fees',
  'report',
  'admin'
];

function getAddress() {
  const address = window.location.hash.replace('#', '');
  return address || 'home';
}

function goTo(address) {
  if (getAddress() === address) {
    showPage();
  } else {
    window.location.hash = address;
  }
}

function showPage() {
  const [address, first, second] = getAddress().split('-');
  let name = PAGES[address] ? address : 'home';

  const isMyProfile = name === 'profile' && !first;
  if (!currentUser && (LOGIN_NEEDED.includes(name) || isMyProfile)) {
    pageAfterLogin = getAddress();
    name = 'login';
  }
  if (name === 'admin' && currentUser.role !== 'admin') {
    name = 'home';
  }

  const app = document.getElementById('app');
  app.innerHTML = PAGES[name](first, second);
  drawMenus(name);

  const heading = app.querySelector('h1');
  document.title = name === 'home' ? 'BookLoop' : heading.textContent + ' | BookLoop';

  // Scroll a chat to the newest message.
  const messages = document.getElementById('messages');
  if (messages) {
    messages.scrollTop = messages.scrollHeight;
  }
}

// ---------- header, phone tabs and footer ----------

function makeMenuLink(address, label, iconName, isOpen, count) {
  return `
    <a href="#${address}" ${isOpen ? 'aria-current="page"' : ''}>
      ${drawIcon(iconName)}<span>${label}</span>
      ${count > 0 ? `<em aria-label="${count} new">${count}</em>` : ''}
    </a>`;
}

function drawMenus(pageName) {
  let chatCount = 0;
  let orderCount = 0;
  if (currentUser) {
    chatCount = getMyChats().filter((chat) => countNewMessages(chat) > 0).length;
    orderCount = data.orders.filter(
      (order) => order.sellerId === currentUser.id && order.status === 'Pending'
    ).length;
  }

  const homeLink = makeMenuLink('home', 'Home', 'home', pageName === 'home');
  const browseLink = makeMenuLink(
    'browse',
    'Browse',
    'search',
    pageName === 'browse' || pageName === 'listing'
  );
  const sellLink = makeMenuLink('sell', 'Sell', 'sell', pageName === 'sell' || pageName === 'edit');
  const chatLink = makeMenuLink(
    'chats',
    'Chats',
    'chat',
    pageName === 'chats' || pageName === 'chat',
    chatCount
  );
  const orderLink = makeMenuLink('orders', 'Orders', 'order', pageName === 'orders', orderCount);

  let headerLinks = browseLink;
  let accountLink = '<a class="login" href="#login">Log in</a>';
  if (currentUser) {
    headerLinks += chatLink + orderLink;
    if (currentUser.role === 'admin') {
      headerLinks += makeMenuLink('admin', 'Admin', 'flag', pageName === 'admin');
    }
    accountLink = `<a class="me" href="#profile" aria-label="Your profile">${makeAvatar(currentUser)}</a>`;
  }

  document.getElementById('header-links').innerHTML = headerLinks;
  document.getElementById('account-link').innerHTML = accountLink;
  document.getElementById('tabs').innerHTML = homeLink + browseLink + sellLink + chatLink + orderLink;
}

function skipToContent(event) {
  event.preventDefault();
  document.getElementById('app').focus();
}

// ---------- events ----------

function openNewPage() {
  const [name, id] = getAddress().split('-');
  bookToDelete = null;
  formPhotos = [];
  if (name === 'edit' && getBook(id)) {
    formPhotos = [...getBook(id).photos];
  }
  showPage();
  window.scrollTo(0, 0);
}

// ---------- live updates ----------

let liveChannel = null;
let updateTimer;

// Supabase sends a signal when a book, chat, message or order changes.
function startLiveUpdates() {
  if (liveChannel) {
    database.removeChannel(liveChannel);
  }
  liveChannel = database.channel('bookloop');
  for (const table of ['books', 'chats', 'messages', 'orders']) {
    liveChannel.on('postgres_changes', { event: '*', schema: 'public', table: table }, updateSoon);
  }
  liveChannel.subscribe();
}

// One sale can send many signals at once, so wait a moment and update only once.
function updateSoon() {
  clearTimeout(updateTimer);
  updateTimer = setTimeout(updatePage, 300);
}

async function updatePage() {
  if (isSaving) {
    updateSoon();
    return;
  }
  try {
    await loadData();
  } catch (error) {
    console.log('Could not update: ' + error.message);
    return;
  }

  // A save started in the meantime. It draws the page itself when it is done.
  if (isSaving) {
    updateSoon();
    return;
  }

  // Do not redraw pages with a big form, because someone may be filling it in.
  const app = document.getElementById('app');
  if (app.querySelector('form.panel, #price-slider')) {
    return;
  }

  // Remember what was typed in the small forms, and put it back after drawing.
  const typed = {};
  for (const field of app.querySelectorAll('input[id], select[id]')) {
    typed[field.id] = { value: field.value, checked: field.checked };
  }
  const focusedId = document.activeElement.id;
  showPage();
  for (const field of app.querySelectorAll('input[id], select[id]')) {
    if (typed[field.id]) {
      field.value = typed[field.id].value;
      field.checked = typed[field.id].checked;
    }
    if (focusedId && field.id === focusedId) {
      field.focus();
    }
  }
}

// ---------- start ----------

async function startSite() {
  const app = document.getElementById('app');
  if (SUPABASE_KEY.includes('YOUR-PUBLISHABLE')) {
    app.innerHTML = '<div class="empty"><p>Add the Supabase address and key in js/config.js.</p></div>';
    return;
  }
  app.innerHTML = '<div class="empty"><p>Loading books...</p></div>';

  try {
    await loadData();
  } catch (error) {
    app.innerHTML = `
      <div class="empty">
        <p>${escapeHtml(getErrorText(error))}</p>
        <button class="btn" onclick="startSite()">Try again</button>
      </div>`;
    return;
  }

  openNewPage();
  startLiveUpdates();
  window.addEventListener('hashchange', openNewPage);

  // Phones stop live updates in the background, so update when the student comes back.
  document.addEventListener('visibilitychange', function () {
    if (document.visibilityState === 'visible') {
      updateSoon();
    }
  });
}

startSite();
