// All pictures are drawn with SVG and CSS, so the site needs no image files.

const COVER_COLORS = [
  { back: '#46627f', text: '#ffffff', picture: '#c6d6e6' },
  { back: '#94604f', text: '#ffffff', picture: '#f0d8ce' },
  { back: '#33696a', text: '#ffffff', picture: '#b7d8d3' },
  { back: '#6a5672', text: '#ffffff', picture: '#ddcfe2' },
  { back: '#d3e0ea', text: '#22333b', picture: '#4a6d8e' },
  { back: '#e8dfcd', text: '#22333b', picture: '#8a6f42' },
  { back: '#5c6d4f', text: '#ffffff', picture: '#d5dfc6' },
  { back: '#cfdfd5', text: '#22333b', picture: '#47765f' },
  { back: '#34475a', text: '#ffffff', picture: '#a9c0d4' }
];

// Drawings for the book covers, one for each course.
const PICTURES = {
  tree: '<path d="M50 14 26 44M50 14 74 44M26 44 13 78M26 44 39 78M74 44 61 78M74 44 87 78"/><circle cx="50" cy="14" r="7" fill="currentColor"/><circle cx="26" cy="44" r="7" fill="currentColor"/><circle cx="74" cy="44" r="7" fill="currentColor"/><circle cx="13" cy="78" r="7" fill="currentColor"/><circle cx="39" cy="78" r="7" fill="currentColor"/><circle cx="61" cy="78" r="7" fill="currentColor"/><circle cx="87" cy="78" r="7" fill="currentColor"/>',
  signal:
    '<circle cx="50" cy="74" r="6" fill="currentColor"/><path d="M36 58a20 20 0 0 1 28 0M24 45a37 37 0 0 1 52 0M12 32a54 54 0 0 1 76 0"/>',
  braces:
    '<path d="M36 14c-14 0-14 8-14 18s0 16-12 18c12 2 12 8 12 18s0 18 14 18M64 14c14 0 14 8 14 18s0 16 12 18c-12 2-12 8-12 18s0 18-14 18"/><circle cx="50" cy="38" r="5" fill="currentColor"/><circle cx="50" cy="62" r="5" fill="currentColor"/>',
  curve:
    '<path d="M10 90V10M10 90h82" stroke-width="2.5"/><path d="M14 78C36 80 40 20 58 20s16 38 32 40"/><path d="M34 82 66 -2" stroke-width="2" stroke-dasharray="5 5"/>',
  atom: '<ellipse cx="50" cy="50" rx="42" ry="16"/><ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(60 50 50)"/><ellipse cx="50" cy="50" rx="42" ry="16" transform="rotate(120 50 50)"/><circle cx="50" cy="50" r="6" fill="currentColor"/>',
  gantt:
    '<g fill="currentColor" stroke="none"><rect x="8" y="14" width="34" height="12"/><rect x="26" y="34" width="40" height="12"/><rect x="46" y="54" width="28" height="12"/><rect x="62" y="74" width="30" height="12"/></g>',
  objects:
    '<rect x="10" y="10" width="50" height="50"/><rect x="26" y="26" width="50" height="50"/><rect x="42" y="42" width="48" height="48" fill="currentColor"/>',
  venn: '<circle cx="36" cy="40" r="26"/><circle cx="64" cy="40" r="26"/><circle cx="50" cy="64" r="26"/>',
  gate: '<path d="M30 20h20a30 30 0 0 1 0 60H30zM6 36h24M6 64h24M80 50h14"/>',
  flow: '<rect x="34" y="8" width="32" height="18"/><path d="M50 26v14M50 40 30 54 50 68 70 54zM30 54H14v22M70 54h16v22"/><rect x="4" y="76" width="22" height="16" fill="currentColor"/><rect x="74" y="76" width="22" height="16" fill="currentColor"/>',
  circuit: '<path d="M10 80V30h16l5-12 9 24 9-24 9 24 9-24 5 12h18v50H58M10 80h32M42 66v28M58 72v16"/>',
  layers:
    '<path d="M50 10 92 32 50 54 8 32z" fill="currentColor"/><path d="M8 50l42 22 42-22M8 68l42 22 42-22"/>',
  scatter:
    '<path d="M8 84 92 18" stroke-width="3"/><circle cx="18" cy="22" r="5" fill="currentColor"/><circle cx="32" cy="34" r="5" fill="currentColor"/><circle cx="28" cy="52" r="5" fill="currentColor"/><circle cx="48" cy="18" r="5" fill="currentColor"/><circle cx="52" cy="36" r="5" fill="currentColor"/><g><circle cx="52" cy="72" r="5"/><circle cx="68" cy="58" r="5"/><circle cx="84" cy="48" r="5"/><circle cx="74" cy="80" r="5"/><circle cx="90" cy="70" r="5"/></g>',
  lock: '<rect x="18" y="44" width="64" height="46" fill="currentColor"/><path d="M32 44V30a18 18 0 0 1 36 0v14"/>',
  quote:
    '<g fill="currentColor" stroke="none"><path d="M10 58V38c0-14 8-22 24-24v10c-8 2-11 6-11 12h11v22zM54 58V38c0-14 8-22 24-24v10c-8 2-11 6-11 12h11v22z"/></g><path d="M10 74h80M10 88h52"/>'
};

const ICONS = {
  home: '<path d="M4 11 12 4l8 7v9h-5v-6H9v6H4z"/>',
  search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 5 5"/>',
  sell: '<path d="M12 5v14M5 12h14"/>',
  chat: '<path d="M4 5h16v11H11l-5 4v-4H4z"/>',
  order: '<path d="M4 8h16l-1.5 12h-13zM8.5 8a3.5 3.5 0 0 1 7 0"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-5 4-7 8-7s8 2 8 7"/>',
  pin: '<path d="M12 21s-7-6.5-7-11.5a7 7 0 0 1 14 0C19 14.5 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.3"/>',
  back: '<path d="M14 5l-7 7 7 7"/>',
  flag: '<path d="M6 21V4h12l-3 4 3 4H6"/>',
  filter: '<path d="M4 7h16M7 12h10M10 17h4"/>',
  camera: '<path d="M3 8h4l2-3h6l2 3h4v11H3z"/><circle cx="12" cy="13" r="3.5"/>',
  send: '<path d="M4 12 20 4l-5 16-4-6z"/>'
};

function drawPicture(name) {
  const shapes = PICTURES[name] || PICTURES.layers;
  return `
    <svg class="motif" viewBox="-4 -4 108 104" fill="none" stroke="currentColor"
      stroke-width="5" stroke-linejoin="round" aria-hidden="true">${shapes}</svg>`;
}

function drawIcon(name) {
  return `
    <svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
      stroke-linejoin="round" stroke-linecap="round" aria-hidden="true">${ICONS[name]}</svg>`;
}

// Removes the part in brackets: "PMBOK (7th)" becomes "PMBOK".
function shortTitle(title) {
  return title.split(' (')[0];
}

// Books next to each other get different colours because 4 steps are skipped each time.
function getCoverColor(book) {
  return COVER_COLORS[(book.id * 4) % COVER_COLORS.length];
}

// Shows the first photo of a book. If it has no photo, a cover is drawn.
function drawCover(book) {
  if (book.photos.length > 0) {
    return `<div class="cover photo"><img alt="" src="${escapeHtml(book.photos[0])}"></div>`;
  }
  const color = getCoverColor(book);
  const title = shortTitle(book.title);
  const course = COURSES.find((item) => item.name === book.course);
  return `
    <div class="cover" style="--bg: ${color.back}; --fg: ${color.text}; --art: ${color.picture}" aria-hidden="true">
      <b class="${title.length > 34 ? 'long' : ''}">${escapeHtml(title)}</b>
      ${drawPicture(course ? course.art : 'layers')}
      <i>${escapeHtml(book.author)}</i>
    </div>`;
}

// A book standing on the shelf of the home page. The id gives each book its own size.
function drawSpine(book) {
  const color = getCoverColor(book);
  const title = shortTitle(book.title);
  const height = 74 + ((book.id * 37) % 27);
  const width = title.length > 34 ? 66 : 40 + ((book.id * 13) % 18);
  return `
    <a class="spine" href="#listing-${book.id}" aria-label="${escapeHtml(title)}, ${formatMoney(book.price)}"
      style="--bg: ${color.back}; --fg: ${color.text}; height: ${height}%; flex-basis: ${width}px">
      <span>${escapeHtml(title)}</span>
      <em>${formatMoney(book.price)}</em>
    </a>`;
}

function drawCampus() {
  return `
    <svg viewBox="0 0 240 150" aria-hidden="true">
      <rect y="122" width="240" height="28" fill="#9dbcae"/>
      <rect x="28" y="44" width="184" height="80" fill="#fff"/>
      <path d="M18 46 120 10l102 36z" fill="#33696a"/>
      <g fill="#d3e0ea">
      <rect x="44" y="60" width="22" height="26"/>
      <rect x="76" y="60" width="22" height="26"/>
      <rect x="142" y="60" width="22" height="26"/>
      <rect x="174" y="60" width="22" height="26"/>
      </g>
      <rect x="106" y="72" width="28" height="52" fill="#34475a"/>
      <path d="M120 118s-22-20-22-37a22 22 0 0 1 44 0c0 17-22 37-22 37z" fill="#fff" stroke="#34475a" stroke-width="4"/>
      <circle cx="120" cy="81" r="7" fill="#34475a"/>
      </svg>`;
}
