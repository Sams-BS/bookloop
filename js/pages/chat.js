// Chat: messages, price offers and pickup suggestions

const QUICK_QUESTIONS = ['Is this still available?', 'Is this the latest edition?', 'Can we meet on campus?'];

// ---------- finding chats ----------

function getMyChats() {
  const chats = data.chats.filter(
    (chat) => chat.buyerId === currentUser.id || chat.sellerId === currentUser.id
  );
  return chats.sort((a, b) => getLastMessageTime(b) - getLastMessageTime(a));
}

function getLastMessageTime(chat) {
  if (chat.messages.length === 0) {
    return 0;
  }
  return chat.messages[chat.messages.length - 1].sentAt;
}

function findChat(bookId, buyerId) {
  return data.chats.find((chat) => chat.bookId === bookId && chat.buyerId === buyerId);
}

function getOtherPerson(chat) {
  if (chat.buyerId === currentUser.id) {
    return getUser(chat.sellerId);
  }
  return getUser(chat.buyerId);
}

function getMySide(chat) {
  return chat.buyerId === currentUser.id ? 'buyer' : 'seller';
}

// chat.seen keeps the id of the last message each student has seen.
function countNewMessages(chat) {
  const lastSeen = chat.seen[getMySide(chat)];
  const newMessages = chat.messages.filter(
    (message) => message.id > lastSeen && message.from !== currentUser.id
  );
  return newMessages.length;
}

async function markChatAsRead(chat) {
  if (countNewMessages(chat) > 0) {
    chat.seen[getMySide(chat)] = chat.messages[chat.messages.length - 1].id;
    await database.rpc('mark_chat_read', { chat: chat.id });
  }
}

// Opens the chat about a book. Creates it if the two students never talked before.
async function openChat(bookId, buyerId) {
  if (!findChat(bookId, buyerId)) {
    const created = await runAction('open_chat', { book: bookId, buyer: buyerId });
    if (!created) {
      return;
    }
  }
  goTo('chat-' + findChat(bookId, buyerId).id);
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
    const book = getBook(chat.bookId);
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
  const message = chat.messages[chat.messages.length - 1];
  if (!message) return 'Say hello';
  if (message.type === 'offer') return 'Offer: ' + formatMoney(message.price);
  if (message.type === 'pickup') return 'Pickup: ' + message.place;
  return message.text;
}

function chatPage(id) {
  const chat = getChat(id);
  const book = chat ? getBook(chat.bookId) : null;
  if (!chat) {
    return notFoundPage('Chat not found.');
  }
  markChatAsRead(chat);

  let messages = '<p class="soft">Say hello.</p>';
  if (chat.messages.length > 0) {
    messages = chat.messages.map((message) => makeBubble(chat, message)).join('');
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

function makeBubble(chat, message) {
  const isMine = message.from === currentUser.id;
  let content = escapeHtml(message.text || '');
  if (message.type === 'offer') {
    content = makeOfferMessage(chat, message, isMine);
  } else if (message.type === 'pickup') {
    content = makePickupMessage(message, isMine);
  }
  return `
    <div class="msg ${message.type} ${isMine ? 'mine' : ''}">
      <div>${content}</div>
      <time>${formatDate(message.sentAt)}</time>
    </div>`;
}

function makeOfferMessage(chat, message, isMine) {
  let label = 'Offer';
  if (message.state === 'accepted') label = 'Offer accepted';
  if (message.state === 'rejected') label = 'Offer declined';

  // The price cannot change after the order was accepted.
  const order = getOpenOrder(chat.bookId, chat.buyerId);
  const orderAccepted = order && order.status === 'Accepted';

  let buttons = '';
  if (!isMine && message.state === 'pending' && !orderAccepted) {
    buttons = `
      <div class="acts">
        <button class="btn" onclick="answerOffer(${message.id}, true)">Accept</button>
        <button class="btn line" onclick="answerOffer(${message.id}, false)">Decline</button>
      </div>`;
  }
  return `<strong>${formatMoney(message.price)}</strong><span>${label}</span>${buttons}`;
}

function makePickupMessage(message, isMine) {
  let button = '';
  if (!isMine && message.state === 'pending') {
    button = `
      <div class="acts">
        <button class="btn" onclick="acceptPickup(${message.id})">Agree</button>
      </div>`;
  }
  return `
    ${drawIcon('pin')}
    <strong>${escapeHtml(message.place)}</strong>
    <span>${formatDate(message.time)}${message.state === 'accepted' ? ', agreed' : ''}</span>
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
        <span><b>${escapeHtml(chat.pickup.place)}</b><br>${formatDate(chat.pickup.time)}</span>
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

// Runs a chat action and draws the chat again.
async function runChatAction(name, values) {
  const worked = await runAction(name, values);
  if (worked) {
    showPage();
  }
  return worked;
}

async function submitMessage(event, chatId) {
  event.preventDefault();
  const text = readForm(event.target).text;
  if (text && (await runChatAction('send_message', { chat: chatId, message: text }))) {
    document.getElementById('message').focus();
  }
}

function sendQuickQuestion(chatId, index) {
  runChatAction('send_message', { chat: chatId, message: QUICK_QUESTIONS[index] });
}

function submitOffer(event, chatId) {
  event.preventDefault();
  const price = Number(readForm(event.target).price);
  if (Number.isInteger(price) && price > 0) {
    runChatAction('send_offer', { chat: chatId, offer: price });
  } else {
    showMessage('Enter your offer as a whole number.');
  }
}

function answerOffer(messageId, accept) {
  runChatAction('answer_offer', { message: messageId, accept: accept });
}

function submitPickup(event, chatId) {
  event.preventDefault();
  const values = readForm(event.target);
  const time = new Date(values.time);
  if (time.getTime() > Date.now()) {
    runChatAction('send_pickup', { chat: chatId, place: values.place, pickup_at: time.toISOString() });
  } else {
    showErrors(event.target, { time: 'Pick a time in the future.' });
  }
}

async function acceptPickup(messageId) {
  if (await runChatAction('accept_pickup', { message: messageId })) {
    showMessage('Pickup agreed');
  }
}

function confirmDeal(chatId) {
  runChatAction('confirm_deal', { chat: chatId });
}
