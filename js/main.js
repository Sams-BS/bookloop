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

// The first click asks, the second click deletes everything.
function resetDemo(button) {
  if (button.textContent === 'Reset demo') {
    button.textContent = 'Erase everything you added?';
    return;
  }
  button.textContent = 'Reset demo';
  data = getSampleData();
  saveData();
  setCurrentUser(null);
  showMessage('Demo reset');
  goTo('home');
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

// Runs when BookLoop changes the data in another tab, for example a new chat message.
// Pages with long forms are not redrawn, because that would erase the typing.
function updateFromOtherTab(event) {
  if (event.key !== DATA_KEY) {
    return;
  }
  data = loadData();
  loadCurrentUser();

  const pagesToUpdate = ['home', 'browse', 'listing', 'chats', 'chat', 'orders', 'mylistings', 'profile'];
  if (!pagesToUpdate.includes(getAddress().split('-')[0])) {
    return;
  }

  // Keep a half-written chat message.
  const oldInput = document.getElementById('message');
  const oldText = oldInput ? oldInput.value : '';
  const wasTyping = oldInput && oldInput === document.activeElement;
  showPage();
  const newInput = document.getElementById('message');
  if (newInput) {
    newInput.value = oldText;
    if (wasTyping) {
      newInput.focus();
    }
  }
}

window.addEventListener('hashchange', openNewPage);
window.addEventListener('storage', updateFromOtherTab);

loadCurrentUser();
openNewPage();
