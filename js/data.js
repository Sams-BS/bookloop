// Lists used in the forms. The fee must be the same as in database/1-setup.sql.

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
