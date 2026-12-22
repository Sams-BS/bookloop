// Orders, reviews and the 5% fee
//
// An order goes: Pending -> Accepted -> Completed
// It can also end as Declined (by the seller) or Cancelled (by the buyer).

const ORDER_STEPS = ['Pending', 'Accepted', 'Completed'];
const STEP_LABELS = ['Requested', 'Accepted', 'Handed over'];

function ordersPage() {
  const orders = data.orders.filter(
    (order) => order.buyerId === currentUser.id || order.sellerId === currentUser.id
  );
  if (orders.length === 0) {
    return makePage('Orders', makeEmptyMessage('No orders yet.', '#browse', 'Browse books'));
  }
  orders.sort((a, b) => b.sentAt - a.sentAt);
  const openOrders = orders.filter((order) => order.status === 'Pending' || order.status === 'Accepted');
  const pastOrders = orders.filter((order) => !openOrders.includes(order));

  let html = openOrders.map(makeOrderCard).join('');
  if (pastOrders.length > 0) {
    html += '<h2>Past orders</h2>' + pastOrders.map(makeOrderCard).join('');
  }
  return makePage('Orders', html, 'mid');
}

function makeOrderCard(order) {
  const book = getBook(order.bookId);
  const isSeller = order.sellerId === currentUser.id;
  const other = getUser(isSeller ? order.buyerId : order.sellerId);
  const isOpen = order.status === 'Pending' || order.status === 'Accepted';

  // The email is shown only after the seller accepts.
  const email = order.status === 'Accepted' ? ', ' + escapeHtml(other.email) : '';

  return `
    <article class="order">
      ${drawCover(book)}
      <div>
        <header>
          <h3><a href="#listing-${book.id}">${escapeHtml(book.title)}</a></h3>
          <strong>${formatMoney(order.price)}</strong>
        </header>
        <p>
          ${isSeller ? 'Selling to' : 'Buying from'}
          <a href="#profile-${other.id}">${escapeHtml(other.name)}</a>${email}
        </p>
        ${makeProgress(order)}
        ${isOpen ? makePickupLine(order) : ''}
        ${isOpen ? makeOrderButtons(order, isSeller) : ''}
        ${order.status === 'Completed' ? makeFeeLink(order, isSeller) + makeReviewPart(order, other) : ''}
      </div>
    </article>`;
}

function makeProgress(order) {
  const currentStep = ORDER_STEPS.indexOf(order.status);
  if (currentStep === -1) {
    return makeBadge(order.status);
  }
  let html = '';
  STEP_LABELS.forEach(function (label, index) {
    html += `<li class="${index <= currentStep ? 'on' : ''}">${label}</li>`;
  });
  return `<ol class="track">${html}</ol>`;
}

function makePickupLine(order) {
  const chat = findChat(order.bookId, order.buyerId);
  let text = 'Pickup not set. Agree it in chat.';
  if (chat && chat.pickup) {
    text = escapeHtml(chat.pickup.place) + ', ' + formatDate(chat.pickup.time);
  }
  return `<p class="place">${drawIcon('pin')}${text}</p>`;
}

function makeOrderButtons(order, isSeller) {
  let html = '';
  if (order.status === 'Pending' && isSeller) {
    html += `
      <button class="btn" onclick="acceptOrder(${order.id})">Accept</button>
      <button class="btn line" onclick="closeOrder(${order.id})">Decline</button>`;
  } else if (order.status === 'Pending') {
    html += `<button class="btn line" onclick="closeOrder(${order.id})">Cancel request</button>`;
  } else {
    const iConfirmed = isSeller ? order.done.seller : order.done.buyer;
    if (iConfirmed) {
      html += '<span class="soft">Waiting for the other student to confirm the handover.</span>';
    } else {
      const label = isSeller ? 'I handed it over' : 'I got the book';
      html += `<button class="btn" onclick="confirmHandover(${order.id})">${label}</button>`;
    }
  }
  html += `
    <button class="btn line" onclick="openChat(${order.bookId}, ${order.buyerId})">
      ${drawIcon('chat')}Chat
    </button>`;
  return `<div class="acts">${html}</div>`;
}

// ---------- order steps ----------

async function requestBook(bookId) {
  if (!currentUser) {
    pageAfterLogin = 'listing-' + bookId;
    goTo('login');
    return;
  }
  if (await runAction('request_book', { book: bookId })) {
    showMessage('Request sent');
    goTo('orders');
  }
}

async function acceptOrder(orderId) {
  if (await runAction('accept_order', { order_id: orderId })) {
    showMessage('Accepted. The book is reserved.');
  }
  showPage();
}

// The seller declines the request, or the buyer cancels it.
async function closeOrder(orderId) {
  if (await runAction('close_order', { order_id: orderId })) {
    showMessage('Request closed');
  }
  showPage();
}

// The sale is complete when both students confirm. Then the seller owes the 5% fee.
async function confirmHandover(orderId) {
  if (await runAction('confirm_handover', { order_id: orderId })) {
    const isCompleted = getOrder(orderId).status === 'Completed';
    showMessage(isCompleted ? 'Done. The book has a new owner.' : 'Handover confirmed');
  }
  showPage();
}

// ---------- reviews ----------

function makeReviewPart(order, other) {
  const myReview = data.reviews.find(
    (review) => review.orderId === order.id && review.writerId === currentUser.id
  );
  if (myReview) {
    return `<p>You rated ${makeStars(myReview.rating)}</p>`;
  }

  // The stars go from 5 to 1 because the CSS shows them in reverse order.
  // That way CSS can colour all stars up to the chosen one.
  let stars = '';
  for (let number = 5; number >= 1; number--) {
    const id = `star-${order.id}-${number}`;
    stars += `
      <input type="radio" id="${id}" name="rating" value="${number}" ${number === 5 ? 'checked' : ''}>
      <label for="${id}" aria-label="${number} stars">★</label>`;
  }
  return `
    <form class="review" onsubmit="submitReview(event, ${order.id})">
      <fieldset><legend>Rate ${escapeHtml(other.name)}</legend>${stars}</fieldset>
      <input id="comment-${order.id}" name="comment" aria-label="Comment" placeholder="How did it go?">
      <button class="btn line">Post review</button>
    </form>`;
}

async function submitReview(event, orderId) {
  event.preventDefault();
  const values = readForm(event.target);
  const review = { order_id: orderId, rating: Number(values.rating), comment: values.comment };
  if (await runAction('post_review', review)) {
    showMessage('Review posted');
    showPage();
  }
}

// ---------- fees ----------

function makeFeeLink(order, isSeller) {
  const fee = data.fees.find((item) => item.orderId === order.id);
  if (isSeller && fee && fee.status === 'Unpaid') {
    return `<p><a href="#fees">Pay the ${formatMoney(fee.amount)} fee</a></p>`;
  }
  return '';
}

function feesPage() {
  const myFees = data.fees.filter((fee) => getOrder(fee.orderId).sellerId === currentUser.id);
  if (myFees.length === 0) {
    const text = 'No fees. You pay 5% only when a book sells.';
    return makePage('Fees', makeEmptyMessage(text, '#sell', 'Sell a book'));
  }
  return makePage('Fees', makeFeeList(myFees), 'mid');
}

// The admin page shows this list too, with the fees of all sellers.
function makeFeeList(fees) {
  let unpaid = 0;
  let paid = 0;
  for (const fee of fees) {
    if (fee.status === 'Paid') {
      paid += fee.amount;
    } else {
      unpaid += fee.amount;
    }
  }
  return `
    <div class="sums">
      <p><strong>${formatMoney(unpaid)}</strong>to pay</p>
      <p><strong>${formatMoney(paid)}</strong>paid</p>
    </div>
    <ul class="rows">${fees.map(makeFeeRow).join('')}</ul>`;
}

function makeFeeRow(fee) {
  const order = getOrder(fee.orderId);
  const seller = getUser(order.sellerId);

  let payment = '';
  if (fee.status === 'Paid') {
    payment = `<small>${escapeHtml(fee.method)}, ${escapeHtml(fee.ref)}</small>`;
  } else if (seller.id === currentUser.id) {
    payment = `
      <form class="inline" onsubmit="submitPayment(event, ${fee.id})">
        <select id="method-${fee.id}" name="method" aria-label="Paid with">${makeOptions(PAY_METHODS)}</select>
        <input id="ref-${fee.id}" name="ref" aria-label="Transaction ID" placeholder="Transaction ID">
        <button class="btn">Record payment</button>
      </form>`;
  }
  return `
    <li>
      ${makeBookRow(getBook(order.bookId), order.price)}
      <span>
        <b>${formatMoney(fee.amount)}</b> ${makeBadge(fee.status)}<br>
        <small>${currentUser.role === 'admin' ? escapeHtml(seller.name) : '5% of the sale'}</small>
      </span>
      ${payment}
    </li>`;
}

async function submitPayment(event, feeId) {
  event.preventDefault();
  const values = readForm(event.target);
  if (!values.ref) {
    showMessage('Enter the transaction ID.');
    return;
  }
  const payment = { fee: feeId, pay_method: values.method, pay_ref: values.ref };
  if (await runAction('pay_fee', payment)) {
    showMessage('Payment recorded');
    showPage();
  }
}
