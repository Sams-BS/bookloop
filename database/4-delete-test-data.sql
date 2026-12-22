-- Deletes the test accounts (bookloop-test-...@example.com) and everything they made.
-- Other accounts are not touched. Paste it into the SQL Editor and press Run.
-- If something goes wrong, nothing is deleted.

do $$
declare
  test_users bigint[];
  test_logins uuid[];
  test_books bigint[];
  test_chats bigint[];
  test_orders bigint[];
begin
  test_users := array(
    select user_id from contacts where email like 'bookloop-test-%@example.com');
  test_logins := array(
    select auth_id from profiles where id = any(test_users));
  test_books := array(
    select id from books where seller_id = any(test_users));
  test_chats := array(
    select id from chats where book_id = any(test_books) or buyer_id = any(test_users));
  test_orders := array(
    select id from orders where book_id = any(test_books) or buyer_id = any(test_users));

  delete from reports
  where reporter_id = any(test_users) or user_id = any(test_users) or book_id = any(test_books);
  delete from fees where order_id = any(test_orders);
  delete from reviews where order_id = any(test_orders);
  delete from orders where id = any(test_orders);
  delete from messages where chat_id = any(test_chats);
  delete from chats where id = any(test_chats);
  delete from books where id = any(test_books);
  delete from contacts where user_id = any(test_users);
  delete from profiles where id = any(test_users);
  delete from auth.users where id = any(test_logins);
end $$;

-- This should answer 0.
select count(*) as test_accounts_left from contacts
where email like 'bookloop-test-%@example.com';
