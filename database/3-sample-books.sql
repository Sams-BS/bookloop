-- Optional: adds 18 sample books, so the site is not empty for a presentation.
-- They will belong to the account with the email below. Register that account first.

insert into books (seller_id, uni, title, author, edition, course, condition, price, pickup)
select contacts.user_id, 'East West University', sample.*
from contacts, (values
  ('Data Structures and Algorithms in C++', 'Adam Drozdek', '4th', 'CSE246 Algorithms', 'Good', 450, 'EWU Library'),
  ('Data Communications and Networking', 'Behrouz A. Forouzan', '5th', 'CSE350 Data Communication', 'Like New', 700, 'EWU Main Gate'),
  ('Programming in ANSI C', 'E. Balagurusamy', '8th', 'CSE103 Structured Programming', 'Fair', 250, 'EWU Library'),
  ('Calculus: Early Transcendentals', 'James Stewart', '8th', 'MAT102 Calculus', 'Good', 600, 'EWU Library'),
  ('Fundamentals of Physics', 'Halliday and Resnick', '10th', 'PHY109 Physics', 'Like New', 800, 'EWU Main Gate'),
  ('Information Technology Project Management', 'Kathy Schwalbe', '9th', 'CSE495 IT Project Management', 'Good', 900, 'EWU Library'),
  ('Java: How to Program', 'Paul Deitel and Harvey Deitel', '11th', 'CSE110 Object Oriented Programming', 'New', 350, 'EWU Main Gate'),
  ('A Guide to the Project Management Body of Knowledge (PMBOK Guide)', 'Project Management Institute', '7th', 'CSE495 IT Project Management', 'Like New', 650, 'Rampura Bus Stop'),
  ('Introduction to Algorithms', 'Cormen, Leiserson, Rivest, Stein', '4th', 'CSE246 Algorithms', 'Good', 1100, 'Badda Link Road'),
  ('Discrete Mathematics and Its Applications', 'Kenneth H. Rosen', '8th', 'CSE106 Discrete Mathematics', 'Good', 550, 'Rampura Bus Stop'),
  ('Digital Design', 'M. Morris Mano', '6th', 'CSE345 Digital Logic Design', 'Like New', 500, 'EWU Library'),
  ('Systems Analysis and Design', 'Kendall and Kendall', '10th', 'CSE347 Information System Analysis and Design', 'Good', 800, 'EWU Main Gate'),
  ('Fundamentals of Electric Circuits', 'Alexander and Sadiku', '7th', 'CSE209 Electrical Circuits', 'Fair', 650, 'Badda Link Road'),
  ('Software Engineering', 'Ian Sommerville', '10th', 'CSE412 Software Engineering', 'Like New', 750, 'EWU Library'),
  ('Head First Java', 'Kathy Sierra and Bert Bates', '3rd', 'CSE110 Object Oriented Programming', 'Good', 400, 'Rampura Bus Stop'),
  ('Introduction to Machine Learning', 'Ethem Alpaydin', '4th', 'CSE475 Machine Learning', 'Like New', 850, 'EWU Library'),
  ('Computer Security: Principles and Practice', 'William Stallings and Lawrie Brown', '4th', 'CSE487 Computer and Cyber Security', 'Good', 700, 'EWU Main Gate'),
  ('A Writer''s Reference', 'Diana Hacker', '9th', 'ENG102 English Composition', 'Good', 400, 'Badda Link Road')
) as sample
where contacts.email = lower('your-email@example.com');

-- To hide them again later:
-- update books set removed = true
-- where seller_id = (select user_id from contacts where email = lower('your-email@example.com'));
