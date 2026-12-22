// Home page

// Only for the "Find it" picture.
const EXAMPLE_BOOKS = [
  {
    id: 1,
    title: 'Computer Security',
    author: 'W. Stallings',
    course: 'CSE487 Computer and Cyber Security',
    photos: []
  },
  { id: 2, title: 'Machine Learning', author: 'E. Alpaydin', course: 'CSE475 Machine Learning', photos: [] },
  {
    id: 5,
    title: 'Software Engineering',
    author: 'I. Sommerville',
    course: 'CSE412 Software Engineering',
    photos: []
  }
];

function homePage() {
  const books = getVisibleBooks().filter((book) => book.status === 'Available');
  const nearBooks = [...books].sort(compareNearest).slice(0, 6);

  return `
    <section class="hero">
      <div class="wrap">
        <h1>Right book,<br>right student,<br>nearby.</h1>
        <form class="search" role="search" onsubmit="searchFromHome(event)">
          ${drawIcon('search')}
          <input id="home-search" name="words" aria-label="Search by title or author"
            placeholder="Title or author" autocomplete="off">
          <button>Search</button>
        </form>
      </div>
      ${makeShelf(books)}
    </section>

    <section class="wrap band">
      <h2>Pick your course</h2>
      <div class="courses">${COURSES.map(makeCourseButton).join('')}</div>
    </section>

    <section class="wrap band">
      <div class="head">
        <h2>Close to you</h2>
        <a href="#browse">See all books</a>
      </div>
      ${makeNearBooks(nearBooks)}
    </section>

    <section class="steps">
      <div class="wrap">
        <div>
          <div class="scene find">${EXAMPLE_BOOKS.map(drawCover).join('')}</div>
          <h3>Find it</h3>
        </div>
        <div>
          <div class="scene talk"><p>Can you do ৳400?</p><p>Yes, deal.</p></div>
          <h3>Agree in chat</h3>
        </div>
        <div>
          <div class="scene meet">${drawCampus()}</div>
          <h3>Meet on campus</h3>
        </div>
      </div>
    </section>

    <section class="wrap earn">
      <div>
        <h2>Sell last semester’s books</h2>
        <label for="price-slider">Your price</label>
        <input id="price-slider" type="range" min="100" max="1500" step="50" value="500"
          oninput="updateCalculator(this.value)">
        <a class="btn" href="#sell">Sell a book</a>
      </div>
      <div class="slip" id="calculator">${makeCalculator(500)}</div>
    </section>`;
}

function makeShelf(books) {
  if (books.length === 0) {
    return '<div class="shelf"></div>';
  }
  return `<div class="shelf"><div>${books.slice(0, 20).map(drawSpine).join('')}</div></div>`;
}

function makeNearBooks(books) {
  if (books.length === 0) {
    return makeEmptyMessage('No books yet. Be the first to sell one.', '#sell', 'Sell a book');
  }
  return makeBookGrid(books);
}

function makeCourseButton(course, index) {
  return `
    <button onclick="chooseCourse(${index})">
      ${drawPicture(course.art)}
      <span>${course.short}</span>
    </button>`;
}

function chooseCourse(index) {
  clearFilters();
  filters.course = COURSES[index].name;
  goTo('browse');
}

function searchFromHome(event) {
  event.preventDefault();
  clearFilters();
  filters.words = readForm(event.target).words;
  goTo('browse');
}

function makeCalculator(price) {
  const fee = getFee(price);
  return `
    <span>You keep</span>
    <strong>${formatMoney(price - fee)}</strong>
    <dl>
      <dt>Price</dt><dd>${formatMoney(price)}</dd>
      <dt>BookLoop fee, 5%</dt><dd>${formatMoney(fee)}</dd>
    </dl>`;
}

function updateCalculator(price) {
  document.getElementById('calculator').innerHTML = makeCalculator(Number(price));
}
