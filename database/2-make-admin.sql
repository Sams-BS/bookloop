-- Makes one account an admin.
-- First register on the website, then write your email below and press Run.
-- It should answer with one row that shows your name.

update profiles
set role = 'admin'
where id = (select user_id from contacts where email = lower('your-email@example.com'))
returning id, name, role;
