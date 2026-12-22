-- BookLoop database setup for Supabase
--
-- Paste this whole file into the SQL Editor of a NEW Supabase project and press Run.
-- Run it once. If there is an error, nothing is saved, so you can fix it and run it again.
--
-- The website's key is public, so anyone can send requests to this database.
-- That is why the rules are here and not only in the website:
--   1. Row level security (RLS) decides which rows each person can read.
--   2. Changes to chats, orders and fees go through functions that check who is asking.

begin;

-- ============================================================
-- 1. Tables
-- ============================================================

-- Public part of an account. The password is kept by Supabase, not here.
create table profiles (
  id bigint generated always as identity primary key,
  auth_id uuid not null unique references auth.users (id),
  name text not null check (length(name) between 1 and 80),
  uni text not null check (length(uni) between 1 and 80),
  dept text not null check (length(dept) between 1 and 60),
  area text not null default '' check (length(area) <= 60),
  role text not null default 'student' check (role in ('student', 'admin')),
  blocked boolean not null default false
);

-- Emails are in their own table because not everyone may see them.
create table contacts (
  user_id bigint primary key references profiles (id),
  email text not null
);

create table books (
  id bigint generated always as identity primary key,
  seller_id bigint not null references profiles (id),
  title text not null check (length(title) between 1 and 150),
  author text not null check (length(author) between 1 and 120),
  edition text not null check (length(edition) between 1 and 20),
  course text not null check (length(course) between 1 and 100),
  condition text not null check (condition in ('New', 'Like New', 'Good', 'Fair')),
  price integer not null check (price between 1 and 100000),
  uni text not null check (length(uni) between 1 and 80),
  pickup text not null check (length(pickup) between 1 and 80),
  photos text[] not null default '{}' check (cardinality(photos) <= 4),
  status text not null default 'Available' check (status in ('Available', 'Reserved', 'Sold')),
  removed boolean not null default false,
  created_at timestamptz not null default now()
);

-- One chat for each book and buyer.
create table chats (
  id bigint generated always as identity primary key,
  book_id bigint not null references books (id),
  buyer_id bigint not null references profiles (id),
  seller_id bigint not null references profiles (id),
  buyer_confirmed boolean not null default false,
  seller_confirmed boolean not null default false,
  agreed_price integer,
  pickup_place text,
  pickup_time timestamptz,
  buyer_seen bigint not null default 0,  -- id of the last message the buyer has seen
  seller_seen bigint not null default 0, -- id of the last message the seller has seen
  unique (book_id, buyer_id)
);

create table messages (
  id bigint generated always as identity primary key,
  chat_id bigint not null references chats (id),
  sender_id bigint not null references profiles (id),
  type text not null check (type in ('text', 'offer', 'pickup')),
  text text check (length(text) between 1 and 1000),
  price integer check (price between 1 and 100000),
  pickup_place text check (length(pickup_place) between 1 and 80),
  pickup_time timestamptz,
  state text check (state in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now()
);

create table orders (
  id bigint generated always as identity primary key,
  book_id bigint not null references books (id),
  buyer_id bigint not null references profiles (id),
  seller_id bigint not null references profiles (id),
  status text not null default 'Pending'
    check (status in ('Pending', 'Accepted', 'Completed', 'Declined', 'Cancelled')),
  price integer not null check (price > 0),
  buyer_done boolean not null default false,
  seller_done boolean not null default false,
  created_at timestamptz not null default now()
);

-- A buyer can have only one open order for a book, and a book only one accepted order.
create unique index one_open_order on orders (book_id, buyer_id) where status in ('Pending', 'Accepted');
create unique index one_accepted_order on orders (book_id) where status = 'Accepted';

create table reviews (
  order_id bigint not null references orders (id),
  writer_id bigint not null references profiles (id),
  about_id bigint not null references profiles (id),
  rating integer not null check (rating between 1 and 5),
  comment text not null default '' check (length(comment) <= 500),
  primary key (order_id, writer_id)
);

create table fees (
  id bigint generated always as identity primary key,
  order_id bigint not null unique references orders (id),
  seller_id bigint not null references profiles (id),
  amount numeric(10, 2) not null,
  status text not null default 'Unpaid' check (status in ('Unpaid', 'Paid')),
  method text not null default '',
  ref text not null default '' check (length(ref) <= 60)
);

-- A report is about a book or about a student.
create table reports (
  id bigint generated always as identity primary key,
  reporter_id bigint not null references profiles (id),
  book_id bigint references books (id),
  user_id bigint references profiles (id),
  reason text not null check (length(reason) between 1 and 100),
  note text not null check (length(note) between 1 and 1000),
  status text not null default 'Pending' check (status in ('Pending', 'Resolved')),
  decision text not null default '',
  created_at timestamptz not null default now(),
  check ((book_id is null) <> (user_id is null))
);

create index on books (seller_id);
create index on chats (buyer_id);
create index on chats (seller_id);
create index on messages (chat_id);
create index on orders (buyer_id);
create index on orders (seller_id);
create index on reviews (about_id);
create index on fees (seller_id);

-- ============================================================
-- 2. Who is asking?
-- ============================================================

-- The profile id of the logged in student. Empty for visitors and blocked students.
create function my_id() returns bigint
language sql stable security definer set search_path = public, pg_temp as $$
  select id from profiles where auth_id = auth.uid() and not blocked;
$$;

create function is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from profiles where id = my_id() and role = 'admin');
$$;

-- Like my_id(), but stops with an error if nobody is logged in.
create function need_login() returns bigint
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if my_id() is null then
    raise exception 'Log in first.';
  end if;
  return my_id();
end;
$$;

create function need_admin() returns bigint
language plpgsql stable security definer set search_path = public, pg_temp as $$
begin
  if not is_admin() then
    raise exception 'Only an admin can do this.';
  end if;
  return my_id();
end;
$$;

-- Runs when someone registers. New accounts are always students.
create function create_profile() returns trigger
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  info jsonb := coalesce(new.raw_user_meta_data, '{}');
  new_id bigint;
begin
  insert into profiles (auth_id, name, uni, dept, area)
  values (
    new.id,
    coalesce(nullif(left(trim(info ->> 'name'), 80), ''), 'Student'),
    coalesce(nullif(left(trim(info ->> 'uni'), 80), ''), 'Not set'),
    coalesce(nullif(left(trim(info ->> 'dept'), 60), ''), 'Not set'),
    coalesce(left(trim(info ->> 'area'), 60), '')
  )
  returning id into new_id;

  insert into contacts (user_id, email) values (new_id, new.email);
  return new;
end;
$$;

create trigger after_register
after insert on auth.users
for each row execute function create_profile();

-- ============================================================
-- 3. Row level security: who can read and add what
-- ============================================================

alter table profiles enable row level security;
alter table contacts enable row level security;
alter table books enable row level security;
alter table chats enable row level security;
alter table messages enable row level security;
alter table orders enable row level security;
alter table reviews enable row level security;
alter table fees enable row level security;
alter table reports enable row level security;

-- Everyone can see profiles and reviews.
create policy "read profiles" on profiles for select using (true);
create policy "read reviews" on reviews for select using (true);

create policy "edit my profile" on profiles for update to authenticated
using (id = (select my_id())) with check (id = (select my_id()));

-- My own email, or the other student's email while our order is accepted.
create policy "read contacts" on contacts for select to authenticated using (
  user_id = (select my_id())
  or (select is_admin())
  or exists (
    select 1 from orders
    where orders.status = 'Accepted'
      and (
        (orders.buyer_id = (select my_id()) and orders.seller_id = contacts.user_id)
        or (orders.seller_id = (select my_id()) and orders.buyer_id = contacts.user_id)
      )
  )
);

create policy "read books" on books for select using (not removed);

-- Deleted books stay visible only for the people who still need them in a chat or an order.
create policy "read deleted books" on books for select to authenticated using (
  seller_id = (select my_id())
  or (select is_admin())
  or exists (select 1 from chats where chats.book_id = books.id and chats.buyer_id = (select my_id()))
  or exists (select 1 from orders where orders.book_id = books.id and orders.buyer_id = (select my_id()))
);

create policy "add my books" on books for insert to authenticated
with check (seller_id = (select my_id()));

create policy "edit my books" on books for update to authenticated
using (seller_id = (select my_id()) and not removed)
with check (seller_id = (select my_id()));

create policy "read my chats" on chats for select to authenticated
using ((select my_id()) in (buyer_id, seller_id));

create policy "read my messages" on messages for select to authenticated using (
  exists (select 1 from chats where chats.id = messages.chat_id and (select my_id()) in (chats.buyer_id, chats.seller_id))
);

create policy "read my orders" on orders for select to authenticated
using ((select my_id()) in (buyer_id, seller_id) or (select is_admin()));

create policy "read my fees" on fees for select to authenticated
using (seller_id = (select my_id()) or (select is_admin()));

create policy "read reports" on reports for select to authenticated
using ((select is_admin()));

create policy "send reports" on reports for insert to authenticated
with check (reporter_id = (select my_id()));

-- ============================================================
-- 4. Chat functions
-- ============================================================

-- Finds a chat and checks that the person asking is part of it.
create function find_my_chat(chat bigint) returns chats
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  found_chat chats;
begin
  select * into found_chat from chats where id = chat for update;
  if found_chat.id is null or need_login() not in (found_chat.buyer_id, found_chat.seller_id) then
    raise exception 'Chat not found.';
  end if;
  return found_chat;
end;
$$;

-- Adds a message and marks the chat as seen by the writer.
create function add_text(chat bigint, message text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into messages (chat_id, sender_id, type, text) values (chat, need_login(), 'text', message);
  perform mark_chat_read(chat);
end;
$$;

create function mark_chat_read(chat bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  c chats := find_my_chat(chat);
  newest bigint;
begin
  select coalesce(max(id), 0) into newest from messages where chat_id = chat;
  if my_id() = c.buyer_id then
    update chats set buyer_seen = newest where id = chat;
  else
    update chats set seller_seen = newest where id = chat;
  end if;
end;
$$;

-- Starts the chat between a buyer and the seller of a book, if it does not exist yet.
create function open_chat(book bigint, buyer bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me bigint := need_login();
  b books;
begin
  if exists (select 1 from chats where book_id = book and buyer_id = buyer and me in (buyer_id, seller_id)) then
    return;
  end if;
  select * into b from books where id = book and not removed;
  if b.id is null then
    raise exception 'This book is no longer listed.';
  end if;
  if buyer = b.seller_id then
    raise exception 'This is your own book.';
  end if;
  -- A seller can start a chat only with someone who sent a request.
  if me <> buyer and not (
    me = b.seller_id and exists (select 1 from orders where book_id = book and buyer_id = buyer)
  ) then
    raise exception 'You cannot open this chat.';
  end if;
  insert into chats (book_id, buyer_id, seller_id) values (book, buyer, b.seller_id)
  on conflict do nothing;
end;
$$;

create function send_message(chat bigint, message text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform find_my_chat(chat);
  perform add_text(chat, trim(message));
end;
$$;

create function send_offer(chat bigint, offer integer) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  c chats := find_my_chat(chat);
begin
  if my_id() <> c.buyer_id then
    raise exception 'Only the buyer can send an offer.';
  end if;
  if c.buyer_confirmed and c.seller_confirmed then
    raise exception 'The deal is already confirmed.';
  end if;
  if not exists (select 1 from books where id = c.book_id and status = 'Available' and not removed) then
    raise exception 'This book is not available.';
  end if;
  insert into messages (chat_id, sender_id, type, price, state)
  values (chat, c.buyer_id, 'offer', offer, 'pending');
  perform mark_chat_read(chat);
end;
$$;

create function answer_offer(message bigint, accept boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m messages;
  c chats;
begin
  select * into m from messages where id = message and type = 'offer';
  c := find_my_chat(m.chat_id);
  select * into m from messages where id = message; -- read again, now that the chat is locked
  if my_id() <> c.seller_id or m.state <> 'pending' then
    raise exception 'You cannot answer this offer.';
  end if;
  if exists (
    select 1 from orders where book_id = c.book_id and buyer_id = c.buyer_id and status in ('Accepted', 'Completed')
  ) then
    raise exception 'The price cannot change after the order was accepted.';
  end if;

  if accept then
    update messages set state = 'accepted' where id = message;
    update chats set agreed_price = m.price where id = c.id;
    update orders set price = m.price
    where book_id = c.book_id and buyer_id = c.buyer_id and status = 'Pending';
    perform add_text(c.id, 'Deal at ৳' || m.price || '.');
  else
    update messages set state = 'rejected' where id = message;
    perform add_text(c.id, 'Sorry, I can’t go that low.');
  end if;
end;
$$;

create function send_pickup(chat bigint, place text, pickup_at timestamptz) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform find_my_chat(chat);
  if pickup_at < now() then
    raise exception 'Pick a time in the future.';
  end if;
  insert into messages (chat_id, sender_id, type, pickup_place, pickup_time, state)
  values (chat, my_id(), 'pickup', place, pickup_at, 'pending');
  perform mark_chat_read(chat);
end;
$$;

create function accept_pickup(message bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  m messages;
  c chats;
begin
  select * into m from messages where id = message and type = 'pickup';
  c := find_my_chat(m.chat_id);
  if m.sender_id = my_id() or m.state <> 'pending' then
    raise exception 'You cannot accept this pickup.';
  end if;
  update messages set state = 'accepted' where id = message;
  update chats set pickup_place = m.pickup_place, pickup_time = m.pickup_time where id = c.id;
end;
$$;

create function confirm_deal(chat bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  c chats := find_my_chat(chat);
begin
  if my_id() = c.buyer_id then
    update chats set buyer_confirmed = true where id = chat;
  else
    update chats set seller_confirmed = true where id = chat;
  end if;
  -- Without an accepted offer, the agreed price is the asking price.
  update chats
  set agreed_price = coalesce(agreed_price, (select price from books where id = c.book_id))
  where id = chat and buyer_confirmed and seller_confirmed;
  perform add_text(chat, 'I confirm the deal.');
end;
$$;

-- ============================================================
-- 5. Book and order functions
-- ============================================================

create function set_book_status(book bigint, new_status text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from books where id = book and seller_id = need_login() and not removed for update;
  if not found then
    raise exception 'You can only change your own books.';
  end if;
  if exists (select 1 from orders where book_id = book and status = 'Accepted') then
    raise exception 'Finish the open order for this book first.';
  end if;
  update books set status = new_status where id = book;
end;
$$;

create function delete_book(book bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  perform 1 from books where id = book and seller_id = need_login() and not removed for update;
  if not found then
    raise exception 'You can only delete your own books.';
  end if;
  if exists (select 1 from orders where book_id = book and status = 'Accepted') then
    raise exception 'Finish the open order for this book first.';
  end if;
  update books set removed = true where id = book;
  update orders set status = 'Declined' where book_id = book and status = 'Pending';
end;
$$;

create function request_book(book bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me bigint := need_login();
  b books;
  agreed integer;
begin
  select * into b from books where id = book for update;
  if b.id is null or b.removed or b.status <> 'Available' then
    raise exception 'This book is not available.';
  end if;
  if exists (select 1 from profiles where id = b.seller_id and blocked) then
    raise exception 'This book is not available.';
  end if;
  if b.seller_id = me then
    raise exception 'This is your own book.';
  end if;
  if exists (select 1 from orders where book_id = book and buyer_id = me and status in ('Pending', 'Accepted')) then
    raise exception 'You already sent a request for this book.';
  end if;
  select agreed_price into agreed from chats where book_id = book and buyer_id = me;
  insert into orders (book_id, buyer_id, seller_id, price)
  values (book, me, b.seller_id, coalesce(agreed, b.price));
end;
$$;

-- The seller chooses one buyer. The other requests for the book are declined.
create function accept_order(order_id bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  o orders;
begin
  select * into o from orders where id = order_id;
  if o.id is null or o.seller_id <> need_login() then
    raise exception 'Order not found.';
  end if;
  perform 1 from books where id = o.book_id and status = 'Available' and not removed for update;
  if not found then
    raise exception 'This book is not available.';
  end if;
  update orders set status = 'Accepted' where id = o.id and status = 'Pending';
  if not found then
    raise exception 'This request is no longer waiting.';
  end if;
  update orders set status = 'Declined' where book_id = o.book_id and status = 'Pending';
  update books set status = 'Reserved' where id = o.book_id;
end;
$$;

-- The seller declines a request, or the buyer cancels it.
create function close_order(order_id bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me bigint := need_login();
begin
  update orders
  set status = case when seller_id = me then 'Declined' else 'Cancelled' end
  where id = order_id and status = 'Pending' and me in (buyer_id, seller_id);
  if not found then
    raise exception 'This request is no longer waiting.';
  end if;
end;
$$;

-- When both students confirm, the book is sold and the seller owes the 5% fee.
create function confirm_handover(order_id bigint) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me bigint := need_login();
  o orders;
begin
  update orders
  set buyer_done = buyer_done or buyer_id = me,
      seller_done = seller_done or seller_id = me
  where id = order_id and status = 'Accepted' and me in (buyer_id, seller_id)
  returning * into o;
  if o.id is null then
    raise exception 'Order not found.';
  end if;

  if o.buyer_done and o.seller_done then
    update orders set status = 'Completed' where id = o.id;
    update books set status = 'Sold' where id = o.book_id;
    insert into fees (order_id, seller_id, amount) values (o.id, o.seller_id, round(o.price * 0.05, 2));
  end if;
end;
$$;

create function post_review(order_id bigint, rating integer, comment text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  me bigint := need_login();
  o orders;
begin
  select * into o from orders where id = post_review.order_id;
  if o.id is null or o.status <> 'Completed' or me not in (o.buyer_id, o.seller_id) then
    raise exception 'You can review only after a finished sale.';
  end if;
  insert into reviews (order_id, writer_id, about_id, rating, comment)
  values (o.id, me, case when me = o.buyer_id then o.seller_id else o.buyer_id end,
    post_review.rating, trim(post_review.comment));
end;
$$;

-- The seller writes down the payment. An admin can compare it with the real payments.
create function pay_fee(fee bigint, pay_method text, pay_ref text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if pay_method not in ('bKash', 'Nagad', 'Bank transfer') or trim(pay_ref) = '' then
    raise exception 'Enter the transaction ID.';
  end if;
  update fees set status = 'Paid', method = pay_method, ref = trim(pay_ref)
  where id = fee and seller_id = need_login() and status = 'Unpaid';
  if not found then
    raise exception 'Fee not found.';
  end if;
end;
$$;

-- ============================================================
-- 6. Admin functions
-- ============================================================

create function set_blocked(user_id bigint, new_blocked boolean) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if need_admin() = user_id then
    raise exception 'You cannot block yourself.';
  end if;
  update profiles set blocked = new_blocked where id = user_id;
end;
$$;

create function set_role(user_id bigint, new_role text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if need_admin() = user_id then
    raise exception 'You cannot change your own type.';
  end if;
  update profiles set role = new_role where id = user_id;
end;
$$;

-- action is 'none', 'remove' (the book) or 'block' (the student or the seller)
create function close_report(report bigint, action text, decision_note text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare
  r reports;
  person bigint;
  result text := 'No action.';
begin
  perform need_admin();
  select * into r from reports where id = report and status = 'Pending' for update;
  if r.id is null then
    raise exception 'This report is already closed.';
  end if;
  if trim(decision_note) = '' then
    raise exception 'Write a decision note first.';
  end if;

  if action = 'remove' and r.book_id is not null then
    update books set removed = true where id = r.book_id;
    update orders set status = 'Declined' where book_id = r.book_id and status = 'Pending';
    result := 'Book removed.';
  elsif action = 'block' then
    person := coalesce(r.user_id, (select seller_id from books where id = r.book_id));
    perform set_blocked(person, true);
    result := 'Account blocked.';
  end if;

  update reports set status = 'Resolved', decision = result || ' ' || trim(decision_note) where id = report;
end;
$$;

-- ============================================================
-- 7. What the website may use
-- ============================================================

-- First take everything away, then give back only what is needed.
revoke all on profiles, contacts, books, chats, messages, orders, reviews, fees, reports from anon, authenticated;
revoke execute on all functions in schema public from public, anon, authenticated;

-- Visitors who are not logged in ("anon") and students ("authenticated")
grant select (id, name, uni, dept, area, role, blocked) on profiles to anon, authenticated;
grant select on books, reviews to anon, authenticated;
grant execute on function my_id(), is_admin() to anon, authenticated;

-- Only students
grant select on contacts, chats, messages, orders, fees, reports to authenticated;
grant update (name, uni, dept, area) on profiles to authenticated;
grant insert (seller_id, title, author, edition, course, condition, price, uni, pickup, photos) on books to authenticated;
grant update (title, author, edition, course, condition, price, uni, pickup, photos) on books to authenticated;
grant insert (reporter_id, book_id, user_id, reason, note) on reports to authenticated;

grant execute on function
  mark_chat_read(bigint),
  open_chat(bigint, bigint),
  send_message(bigint, text),
  send_offer(bigint, integer),
  answer_offer(bigint, boolean),
  send_pickup(bigint, text, timestamptz),
  accept_pickup(bigint),
  confirm_deal(bigint),
  set_book_status(bigint, text),
  delete_book(bigint),
  request_book(bigint),
  accept_order(bigint),
  close_order(bigint),
  confirm_handover(bigint),
  post_review(bigint, integer, text),
  pay_fee(bigint, text, text),
  set_blocked(bigint, boolean),
  set_role(bigint, text),
  close_report(bigint, text, text)
to authenticated;

-- ============================================================
-- 8. Live updates and book photos
-- ============================================================

-- The website hears about changes in these tables without a refresh.
alter publication supabase_realtime add table books, chats, messages, orders;

-- Photos can be opened by everyone. The website makes them small, so 1 MB is enough.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('book-photos', 'book-photos', true, 1048576, '{image/jpeg}');

-- Each student can add photos only to their own folder.
create policy "add my photos" on storage.objects for insert to authenticated with check (
  bucket_id = 'book-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
  and (select public.my_id()) is not null
);

create policy "see my photos" on storage.objects for select to authenticated using (
  bucket_id = 'book-photos'
  and (storage.foldername(name))[1] = (select auth.uid())::text
);

commit;
