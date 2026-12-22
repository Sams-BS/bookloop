// Browse page: search, filters and sorting

const filters = {};
clearFilters();

function clearFilters() {
  filters.words = '';
  filters.course = '';
  filters.uni = '';
  filters.pickup = '';
  filters.cond = '';
  filters.min = '';
  filters.max = '';
  filters.onlyAvailable = true;
  filters.sort = 'Nearest';
}

function browsePage() {
  const courseNames = COURSES.map((course) => course.name);
  const placeNames = LOCATIONS.map((location) => location.name);
  const openOnDesktop = window.innerWidth > 860 ? 'open' : '';

  return `
    <div class="wrap page browse">
      <h1 class="sr">Browse books</h1>
      <div class="search">
        ${drawIcon('search')}
        <input id="search" type="search" value="${escapeHtml(filters.words)}"
          aria-label="Search by title or author" placeholder="Title or author"
          oninput="changeFilter('words', this.value)">
      </div>

      <details class="filters" ${openOnDesktop}>
        <summary>${drawIcon('filter')}Filters</summary>
        <div>
          ${makeFilterSelect('course', 'Course', courseNames)}
          ${makeFilterSelect('uni', 'University', UNIVERSITIES)}
          ${makeFilterSelect('pickup', 'Pickup point', placeNames)}
          ${makeFilterSelect('cond', 'Condition', CONDITIONS)}
          <div class="two">
            ${makePriceFilter('min', 'From ৳')}
            ${makePriceFilter('max', 'To ৳')}
          </div>
          <label class="check">
            <input type="checkbox" ${filters.onlyAvailable ? 'checked' : ''}
              onchange="changeFilter('onlyAvailable', this.checked)">
            Available only
          </label>
          <div class="field">
            <label for="filter-sort">Sort by</label>
            <select id="filter-sort" onchange="changeFilter('sort', this.value)">
              ${makeOptions(['Nearest', 'Newest', 'Lowest price', 'Highest price'], filters.sort)}
            </select>
          </div>
          <button class="btn line" onclick="resetFilters()">Clear filters</button>
        </div>
      </details>

      <div id="results">${makeResults()}</div>
    </div>`;
}

function makeFilterSelect(name, label, list) {
  return `
    <div class="field">
      <label for="filter-${name}">${label}</label>
      <select id="filter-${name}" onchange="changeFilter('${name}', this.value)">
        ${makeOptions(list, filters[name], 'Any')}
      </select>
    </div>`;
}

function makePriceFilter(name, label) {
  return `
    <div class="field">
      <label for="filter-${name}">${label}</label>
      <input id="filter-${name}" type="number" min="0" value="${escapeHtml(filters[name])}"
        oninput="changeFilter('${name}', this.value)">
    </div>`;
}

function changeFilter(name, value) {
  filters[name] = value;
  document.getElementById('results').innerHTML = makeResults();
}

function resetFilters() {
  clearFilters();
  showPage();
}

function makeResults() {
  const books = getVisibleBooks().filter(matchesFilters);
  sortBooks(books);

  if (books.length === 0) {
    return `
      <div class="empty">
        ${drawPicture('scatter')}
        <p>No books match.</p>
        <button class="btn" onclick="resetFilters()">Clear filters</button>
      </div>`;
  }
  const word = books.length === 1 ? 'book' : 'books';
  return `<p class="count">${books.length} ${word}</p>` + makeBookGrid(books);
}

function matchesFilters(book) {
  const words = filters.words.trim().toLowerCase();
  const titleAndAuthor = (book.title + ' ' + book.author).toLowerCase();

  if (words && !titleAndAuthor.includes(words)) return false;
  if (filters.course && book.course !== filters.course) return false;
  if (filters.uni && book.uni !== filters.uni) return false;
  if (filters.pickup && book.pickup !== filters.pickup) return false;
  if (filters.cond && book.cond !== filters.cond) return false;
  if (filters.min && book.price < Number(filters.min)) return false;
  if (filters.max && book.price > Number(filters.max)) return false;
  if (filters.onlyAvailable && book.status !== 'Available') return false;
  return true;
}

function sortBooks(books) {
  if (filters.sort === 'Lowest price') {
    books.sort((a, b) => a.price - b.price);
  } else if (filters.sort === 'Highest price') {
    books.sort((a, b) => b.price - a.price);
  } else if (filters.sort === 'Newest') {
    books.sort((a, b) => b.added - a.added);
  } else {
    books.sort(compareNearest);
  }
}

// Gives points to a book: available, then same university, then same area.
function getNearPoints(book) {
  const myUniversity = currentUser ? currentUser.uni : UNIVERSITIES[0];
  const myArea = currentUser ? currentUser.area : AREAS[0];
  let points = 0;
  if (book.status === 'Available') points += 4;
  if (book.uni === myUniversity) points += 2;
  if (getArea(book.pickup) === myArea) points += 1;
  return points;
}

// More points come first. If the points are the same, the newer book comes first.
function compareNearest(a, b) {
  const difference = getNearPoints(b) - getNearPoints(a);
  if (difference !== 0) {
    return difference;
  }
  return b.added - a.added;
}
