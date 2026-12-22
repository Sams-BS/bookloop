// Lists used in the forms, and the sample data the site starts with.

const LOCATIONS = [
  { name: 'EWU Library', area: 'Aftabnagar' },
  { name: 'EWU Main Gate', area: 'Aftabnagar' },
  { name: 'Rampura Bus Stop', area: 'Rampura' },
  { name: 'Badda Link Road', area: 'Badda' }
];
const AREAS = ['Aftabnagar', 'Rampura', 'Badda'];
const UNIVERSITIES = ['East West University', 'North South University', 'BRAC University'];
const CONDITIONS = ['New', 'Like New', 'Good', 'Fair'];
const STATUSES = ['Available', 'Reserved', 'Sold'];
const REASONS = [
  'Wrong or misleading information',
  'Fake or unsafe listing',
  'Rude or abusive behaviour',
  'Other'
];
const PAY_METHODS = ['bKash', 'Nagad', 'Bank transfer'];
const COMMISSION = 0.05; // 5%

// art is the name of the drawing on the cover (see art.js)
const COURSES = [
  { name: 'CSE103 Structured Programming', short: 'Programming', art: 'braces' },
  { name: 'CSE106 Discrete Mathematics', short: 'Discrete maths', art: 'venn' },
  { name: 'CSE110 Object Oriented Programming', short: 'OOP', art: 'objects' },
  { name: 'CSE209 Electrical Circuits', short: 'Circuits', art: 'circuit' },
  { name: 'CSE246 Algorithms', short: 'Algorithms', art: 'tree' },
  { name: 'CSE345 Digital Logic Design', short: 'Digital logic', art: 'gate' },
  { name: 'CSE347 Information System Analysis and Design', short: 'System analysis', art: 'flow' },
  { name: 'CSE350 Data Communication', short: 'Networking', art: 'signal' },
  { name: 'CSE412 Software Engineering', short: 'Software', art: 'layers' },
  { name: 'CSE475 Machine Learning', short: 'Machine learning', art: 'scatter' },
  { name: 'CSE487 Computer and Cyber Security', short: 'Security', art: 'lock' },
  { name: 'CSE495 IT Project Management', short: 'Project management', art: 'gantt' },
  { name: 'MAT102 Calculus', short: 'Calculus', art: 'curve' },
  { name: 'PHY109 Physics', short: 'Physics', art: 'atom' },
  { name: 'ENG102 English Composition', short: 'English', art: 'quote' }
];

// Makes one sample student. All of them study CSE at East West University.
function makeSampleStudent(id, name, emailName, area) {
  return {
    id: id,
    name: name,
    email: emailName + '@bookloop.demo',
    uni: 'East West University',
    dept: 'CSE',
    role: 'student',
    blocked: false,
    area: area,
    demo: true
  };
}

// Makes one sample book. courseCode is the start of the course name, like "CSE246".
function makeSampleBook(id, sellerId, title, author, edition, courseCode, cond, price, pickup) {
  const course = COURSES.find((item) => item.name.startsWith(courseCode));
  return {
    id: id,
    sellerId: sellerId,
    title: title,
    author: author,
    edition: edition,
    course: course.name,
    cond: cond,
    price: price,
    uni: 'East West University',
    pickup: pickup,
    photos: [],
    status: 'Available',
    removed: false,
    added: hoursAgo((19 - id) * 24)
  };
}

function hoursAgo(hours) {
  return Date.now() - hours * 60 * 60 * 1000;
}

function getSampleData() {
  // The sample pickup is three days from now at 1 PM.
  const pickupDay = new Date();
  pickupDay.setDate(pickupDay.getDate() + 3);
  pickupDay.setHours(13, 0, 0, 0);
  const pickupTime = pickupDay.getTime();

  const sampleData = {
    version: 1,
    users: [
      makeSampleStudent(1, 'Nawshin Jahan Mozumder', 'nawshin', 'Aftabnagar'),
      makeSampleStudent(2, 'Sams Bin Shahadat', 'sams', 'Aftabnagar'),
      makeSampleStudent(3, 'Zerin Refa Shamma', 'zerin', 'Rampura'),
      makeSampleStudent(4, 'Md. Shadman Amin', 'shadman', 'Badda'),
      makeSampleStudent(5, 'Umma Honey Omi', 'omi', 'Rampura'),
      {
        id: 6,
        name: 'Admin',
        email: 'admin@bookloop.demo',
        uni: 'BookLoop',
        dept: 'Administration',
        role: 'admin',
        blocked: false,
        area: '',
        demo: true
      }
    ],
    // id, seller id, title, author, edition, course, condition, price, pickup point
    listings: [
      makeSampleBook(1, 1, 'Data Structures and Algorithms in C++', 'Adam Drozdek', '4th', 'CSE246', 'Good', 450, 'EWU Library'),
      makeSampleBook(2, 1, 'Data Communications and Networking', 'Behrouz A. Forouzan', '5th', 'CSE350', 'Like New', 700, 'EWU Main Gate'),
      makeSampleBook(3, 2, 'Programming in ANSI C', 'E. Balagurusamy', '8th', 'CSE103', 'Fair', 250, 'EWU Library'),
      makeSampleBook(4, 3, 'Calculus: Early Transcendentals', 'James Stewart', '8th', 'MAT102', 'Good', 600, 'EWU Library'),
      makeSampleBook(5, 3, 'Fundamentals of Physics', 'Halliday and Resnick', '10th', 'PHY109', 'Like New', 800, 'EWU Main Gate'),
      makeSampleBook(6, 4, 'Information Technology Project Management', 'Kathy Schwalbe', '9th', 'CSE495', 'Good', 900, 'EWU Library'),
      makeSampleBook(7, 2, 'Java: How to Program', 'Paul Deitel and Harvey Deitel', '11th', 'CSE110', 'New', 350, 'EWU Main Gate'),
      makeSampleBook(8, 5, 'A Guide to the Project Management Body of Knowledge (PMBOK Guide)', 'Project Management Institute', '7th', 'CSE495', 'Like New', 650, 'Rampura Bus Stop'),
      makeSampleBook(9, 4, 'Introduction to Algorithms', 'Cormen, Leiserson, Rivest, Stein', '4th', 'CSE246', 'Good', 1100, 'Badda Link Road'),
      makeSampleBook(10, 5, 'Discrete Mathematics and Its Applications', 'Kenneth H. Rosen', '8th', 'CSE106', 'Good', 550, 'Rampura Bus Stop'),
      makeSampleBook(11, 3, 'Digital Design', 'M. Morris Mano', '6th', 'CSE345', 'Like New', 500, 'EWU Library'),
      makeSampleBook(12, 1, 'Systems Analysis and Design', 'Kendall and Kendall', '10th', 'CSE347', 'Good', 800, 'EWU Main Gate'),
      makeSampleBook(13, 4, 'Fundamentals of Electric Circuits', 'Alexander and Sadiku', '7th', 'CSE209', 'Fair', 650, 'Badda Link Road'),
      makeSampleBook(14, 2, 'Software Engineering', 'Ian Sommerville', '10th', 'CSE412', 'Like New', 750, 'EWU Library'),
      makeSampleBook(15, 5, 'Head First Java', 'Kathy Sierra and Bert Bates', '3rd', 'CSE110', 'Good', 400, 'Rampura Bus Stop'),
      makeSampleBook(16, 3, 'Introduction to Machine Learning', 'Ethem Alpaydin', '4th', 'CSE475', 'Like New', 850, 'EWU Library'),
      makeSampleBook(17, 2, 'Computer Security: Principles and Practice', 'William Stallings and Lawrie Brown', '4th', 'CSE487', 'Good', 700, 'EWU Main Gate'),
      makeSampleBook(18, 4, "A Writer's Reference", 'Diana Hacker', '9th', 'ENG102', 'Good', 400, 'Badda Link Road')
    ],
    chats: [
      {
        id: 1,
        listingId: 2,
        buyerId: 3,
        confirm: { buyer: false, seller: false },
        agreedPrice: null,
        pickup: null,
        read: { 1: 2, 3: 1 },
        msgs: [
          { from: 3, type: 'text', text: 'Is this book still available?', at: hoursAgo(51) },
          { from: 1, type: 'text', text: 'Yes, it is available.', at: hoursAgo(50) }
        ]
      },
      {
        id: 2,
        listingId: 3,
        buyerId: 1,
        confirm: { buyer: true, seller: true },
        agreedPrice: 250,
        pickup: { at: pickupTime, place: 'EWU Library' },
        read: { 1: 3, 2: 3 },
        msgs: [
          { from: 1, type: 'text', text: 'Is this book still available?', at: hoursAgo(29) },
          { from: 2, type: 'text', text: 'Yes. Pickup at the library?', at: hoursAgo(28) },
          {
            from: 1,
            type: 'pickup',
            pickup: { at: pickupTime, place: 'EWU Library', state: 'accepted' },
            at: hoursAgo(27)
          }
        ]
      }
    ],
    orders: [
      {
        id: 1,
        listingId: 7,
        buyerId: 4,
        sellerId: 2,
        status: 'Completed',
        price: 350,
        at: hoursAgo(216),
        done: { buyer: true, seller: true },
        reviews: {
          4: { rating: 5, comment: 'Book was exactly as described. Easy pickup.' },
          2: { rating: 4, comment: 'Polite and on time.' }
        }
      },
      {
        id: 2,
        listingId: 3,
        buyerId: 1,
        sellerId: 2,
        status: 'Pending',
        price: 250,
        at: hoursAgo(24),
        done: { buyer: false, seller: false },
        reviews: {}
      }
    ],
    reports: [
      {
        id: 1,
        by: 4,
        type: 'listing',
        target: 5,
        reason: 'Wrong or misleading information',
        note: 'Listing says Like New but the cover is torn.',
        status: 'Pending',
        decision: '',
        at: hoursAgo(24)
      }
    ],
    fees: [{ id: 1, orderId: 1, amount: 17.5, status: 'Unpaid', method: '', ref: '' }]
  };

  sampleData.listings[6].status = 'Sold'; // Java: How to Program
  return sampleData;
}
