// Chat: messages, price offers and pickup suggestions

const QUICK_QUESTIONS = ['Is this still available?', 'Is this the latest edition?', 'Can we meet on campus?'];

// ---------- finding chats ----------

function getMyChats() {
  const chats = data.chats.filter(
    (chat) => chat.buyerId === currentUser.id || getBook(chat.listingId).sellerId === currentUser.id
  );
  return chats.sort((a, b) => getLastMessageTime(b) - getLastMessageTime(a));
}

function getLastMessageTime(chat) {
  if (chat.msgs.length === 0) {
    return 0;
  }
  return chat.msgs[chat.msgs.length - 1].at;
}

function findChat(bookId, buyerId) {
  return data.chats.find((chat) => chat.listingId === bookId && chat.buyerId === buyerId);
}

function getOtherPerson(chat) {
  if (chat.buyerId === currentUser.id) {
    return getUser(getBook(chat.listingId).sellerId);
  }
  return getUser(chat.buyerId);
}

// chat.read keeps how many messages each student has already seen.
function countNewMessages(chat) {
  const seen = chat.read[currentUser.id] || 0;
  const newMessages = chat.msgs.slice(seen);
  return newMessages.filter((message) => message.from !== currentUser.id).length;
}

function markChatAsRead(chat) {
  if (chat.read[currentUser.id] !== chat.msgs.length) {
    chat.read[currentUser.id] = chat.msgs.length;
    saveData();
  }
}

// Opens the chat about a book. Creates it if the two students never talked before.
function openChat(bookId, buyerId) {
  let chat = findChat(bookId, buyerId);
  if (!chat) {
    chat = {
      id: getNextId(data.chats),
      listingId: bookId,
      buyerId: buyerId,
      confirm: { buyer: false, seller: false },
      agreedPrice: null,
      pickup: null,
      read: {},
      msgs: []
    };
    data.chats.push(chat);
    saveData();
  }
  goTo('chat-' + chat.id);
}

function chatWithSeller(bookId) {
  if (!currentUser) {
    pageAfterLogin = 'listing-' + bookId;
    goTo('login');
    return;
  }
  openChat(bookId, currentUser.id);
}

// ---------- pages ----------

function chatsPage() {
  if (getMyChats().length === 0) {
    return makePage('Chats', makeEmptyMessage('No chats yet.', '#browse', 'Browse books'));
  }
  return makePage('Chats', makeChatList(), 'narrow');
}

function makeChatList(openChatId) {
  let html = '';
  for (const chat of getMyChats()) {
    const book = getBook(chat.listingId);
    const newCount = countNewMessages(chat);
    html += `
      <li>
        <a href="#chat-${chat.id}" ${chat.id === openChatId ? 'aria-current="page"' : ''}>
          ${drawCover(book)}
          <span>
            <b>${escapeHtml(getOtherPerson(chat).name)}</b>
            <small>${escapeHtml(shortTitle(book.title))}</small>
            <small>${escapeHtml(getLastMessageText(chat))}</small>
          </span>
          ${newCount > 0 ? `<em>${newCount}</em>` : ''}
        </a>
      </li>`;
  }
  return `<ul class="chatlist">${html}</ul>`;
}

function getLastMessageText(chat) {
  const message = chat.msgs[chat.msgs.length - 1];
  if (!message) return 'Say hello';
  if (message.type === 'offer') return 'Offer: ' + formatMoney(message.offer.price);
  if (message.type === 'pickup') return 'Pickup: ' + message.pickup.place;
  return message.text;
}

function chatPage(id) {
  const chat = getChat(id);
  const book = chat ? getBook(chat.listingId) : null;
  if (!chat || (chat.buyerId !== currentUser.id && book.sellerId !== currentUser.id)) {
    return notFoundPage('Chat not found.');
  }
  markChatAsRead(chat);

  let messages = '<p class="soft">Say hello.</p>';
  if (chat.msgs.length > 0) {
    messages = chat.msgs.map((message, index) => makeMessage(chat, message, index)).join('');
  }
  const isBuyer = chat.buyerId === currentUser.id;

  return `
    <div class="wrap page chat">
      <h1 class="sr">Chat with ${escapeHtml(getOtherPerson(chat).name)}</h1>
      <aside class="side">${makeChatList(chat.id)}</aside>
      <section class="talkbox">
        <header>
          <a class="back" href="#chats" aria-label="All chats">${drawIcon('back')}</a>
          ${makePersonLink(getOtherPerson(chat))}
        </header>
        <div class="msgs" id="messages">${messages}</div>
        ${isBuyer && book.status === 'Available' ? makeQuickQuestions(chat) : ''}
        <form class="send" onsubmit="submitMessage(event, ${chat.id})">
          <input id="message" name="text" aria-label="Message" placeholder="Message" autocomplete="off">
          <button aria-label="Send">${drawIcon('send')}</button>
        </form>
      </section>
      <aside class="deal">${makeDealBox(chat, book, isBuyer)}</aside>
    </div>`;
}

function makeQuickQuestions(chat) {
  let html = '';
  QUICK_QUESTIONS.forEach(function (question, index) {
    html += `<button onclick="sendQuickQuestion(${chat.id}, ${index})">${question}</button>`;
  });
  return `<div class="quick">${html}</div>`;
}

// ---------- one message ----------

function makeMessage(chat, message, index) {
  const isMine = message.from === currentUser.id;
  let content = escapeHtml(message.text || '');
  if (message.type === 'offer') {
    content = makeOfferMessage(chat, message, index, isMine);
  } else if (message.type === 'pickup') {
    content = makePickupMessage(chat, message, index, isMine);
  }
  return `
    <div class="msg ${message.type} ${isMine ? 'mine' : ''}">
      <div>${content}</div>
      <time>${formatDate(message.at)}</time>
    </div>`;
}

function makeOfferMessage(chat, message, index, isMine) {
  const offer = message.offer;
  let label = 'Offer';
  if (offer.state === 'accepted') label = 'Offer accepted';
  if (offer.state === 'rejected') label = 'Offer declined';

  // The price cannot change after the order was accepted.
  const order = getOpenOrder(chat.listingId, chat.buyerId);
  const orderAccepted = order && order.status === 'Accepted';

  let buttons = '';
  if (!isMine && offer.state === 'pending' && !orderAccepted) {
    buttons = `
      <div class="acts">
        <button class="btn" onclick="acceptOffer(${chat.id}, ${index})">Accept</button>
        <button class="btn line" onclick="declineOffer(${chat.id}, ${index})">Decline</button>
      </div>`;
  }
  return `<strong>${formatMoney(offer.price)}</strong><span>${label}</span>${buttons}`;
}

function makePickupMessage(chat, message, index, isMine) {
  const pickup = message.pickup;
  let button = '';
  if (!isMine && pickup.state === 'pending') {
    button = `
      <div class="acts">
        <button class="btn" onclick="acceptPickup(${chat.id}, ${index})">Agree</button>
      </div>`;
  }
  return `
    ${drawIcon('pin')}
    <strong>${escapeHtml(pickup.place)}</strong>
    <span>${formatDate(pickup.at)}${pickup.state === 'accepted' ? ', agreed' : ''}</span>
    ${button}`;
}

// ---------- the box beside the chat ----------

function makeDealBox(chat, book, isBuyer) {
  const order = getOpenOrder(book.id, chat.buyerId);
  const isAvailable = book.status === 'Available';
  const bothConfirmed = chat.confirm.buyer && chat.confirm.seller;
  const iConfirmed = isBuyer ? chat.confirm.buyer : chat.confirm.seller;

  let html = `
    ${makeBookRow(book)}
    ${makeBadge(book.status)}
    <p class="agreed">
      <span>${chat.agreedPrice ? 'Agreed price' : 'Asking price'}</span>
      <strong>${formatMoney(chat.agreedPrice || book.price)}</strong>
    </p>`;

  if (bothConfirmed) {
    html += '<p class="ok">Deal confirmed</p>';
  } else if (isAvailable && iConfirmed) {
    html += '<p class="soft">Waiting for the other student to confirm.</p>';
  } else if (isAvailable) {
    html += `<button class="btn line" onclick="confirmDeal(${chat.id})">Confirm deal</button>`;
  }

  if (order) {
    html += '<a class="btn" href="#orders">View order</a>';
  } else if (isBuyer && isAvailable) {
    html += `<button class="btn" onclick="requestBook(${book.id})">Request to buy</button>`;
  }

  if (isBuyer && isAvailable && !order && !bothConfirmed) {
    html += `
      <form class="inline" onsubmit="submitOffer(event, ${chat.id})">
        <input id="offer" name="price" type="number" min="1" aria-label="Your offer in taka" placeholder="Your offer ৳">
        <button class="btn line">Offer</button>
      </form>`;
  }

  if (chat.pickup) {
    html += `
      <p class="place">
        ${drawIcon('pin')}
        <span><b>${escapeHtml(chat.pickup.place)}</b><br>${formatDate(chat.pickup.at)}</span>
      </p>`;
  }
  if (book.status !== 'Sold') {
    html += makePickupForm(chat, book);
  }
  return html;
}

function makePickupForm(chat, book) {
  const placeNames = LOCATIONS.map((location) => location.name);
  return `
    <details ${chat.pickup ? '' : 'open'}>
      <summary>${chat.pickup ? 'Change pickup' : 'Suggest a pickup'}</summary>
      <form novalidate onsubmit="submitPickup(event, ${chat.id})">
        ${makeSelect('place', 'Place', placeNames, book.pickup)}
        ${makeInput('time', 'Time', getTomorrow(), 'type="datetime-local"')}
        <button class="btn line">Send</button>
      </form>
    </details>`;
}

// Tomorrow at 1 PM, written the way a datetime-local input needs it: 2026-12-23T13:00
function getTomorrow() {
  const day = new Date();
  day.setDate(day.getDate() + 1);
  const month = String(day.getMonth() + 1).padStart(2, '0');
  const date = String(day.getDate()).padStart(2, '0');
  return `${day.getFullYear()}-${month}-${date}T13:00`;
}

// ---------- sending ----------

function addMessage(chat, message) {
  message.from = currentUser.id;
  message.at = Date.now();
  chat.msgs.push(message);
  saveData();
  showPage();
}

function submitMessage(event, chatId) {
  event.preventDefault();
  const text = readForm(event.target).text;
  if (text) {
    addMessage(getChat(chatId), { type: 'text', text: text });
    document.getElementById('message').focus();
  }
}

function sendQuickQuestion(chatId, index) {
  addMessage(getChat(chatId), { type: 'text', text: QUICK_QUESTIONS[index] });
}

function submitOffer(event, chatId) {
  event.preventDefault();
  const price = Number(readForm(event.target).price);
  if (price > 0) {
    addMessage(getChat(chatId), { type: 'offer', offer: { price: price, state: 'pending' } });
  } else {
    showMessage('Enter your offer.');
  }
}

function acceptOffer(chatId, index) {
  const chat = getChat(chatId);
  const offer = chat.msgs[index].offer;
  offer.state = 'accepted';
  chat.agreedPrice = offer.price;

  // If the buyer already sent a request, it gets the new price.
  const order = getOpenOrder(chat.listingId, chat.buyerId);
  if (order && order.status === 'Pending') {
    order.price = offer.price;
  }
  addMessage(chat, { type: 'text', text: `Deal at ${formatMoney(offer.price)}.` });
}

function declineOffer(chatId, index) {
  const chat = getChat(chatId);
  chat.msgs[index].offer.state = 'rejected';
  addMessage(chat, { type: 'text', text: 'Sorry, I can’t go that low.' });
}

function submitPickup(event, chatId) {
  event.preventDefault();
  const values = readForm(event.target);
  const time = new Date(values.time).getTime();
  if (time > Date.now()) {
    const pickup = { place: values.place, at: time, state: 'pending' };
    addMessage(getChat(chatId), { type: 'pickup', pickup: pickup });
  } else {
    showErrors(event.target, { time: 'Pick a time in the future.' });
  }
}

function acceptPickup(chatId, index) {
  const chat = getChat(chatId);
  const pickup = chat.msgs[index].pickup;
  pickup.state = 'accepted';
  chat.pickup = { place: pickup.place, at: pickup.at };
  saveData();
  showMessage('Pickup agreed');
  showPage();
}

function confirmDeal(chatId) {
  const chat = getChat(chatId);
  if (chat.buyerId === currentUser.id) {
    chat.confirm.buyer = true;
  } else {
    chat.confirm.seller = true;
  }
  if (chat.confirm.buyer && chat.confirm.seller && !chat.agreedPrice) {
    chat.agreedPrice = getBook(chat.listingId).price;
  }
  addMessage(chat, { type: 'text', text: 'I confirm the deal.' });
}
