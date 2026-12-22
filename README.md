# BookLoop

A campus marketplace where university students buy and sell used textbooks.
Made by Group 05 for CSE495 (IT Project Management and Entrepreneurship), East West University.

## Features

- Register, log in and edit your profile
- List a book with photos, price, condition and pickup point
- Search by title or author, filter by course, university, pickup point, condition and price
- Chat with the seller, make an offer, agree a price and a pickup time
- Request a book, accept the request and confirm the handover from both sides
- Rate the other student after the sale
- 5% seller fee with payment records
- Report a book or a student, with an admin page to handle reports and accounts

## Set it up

The site keeps its data in [Supabase](https://supabase.com), a free online database.

1. Create a Supabase project.
2. Open **SQL Editor**, paste everything from `database/1-setup.sql` and press **Run**.
3. Open **Authentication**, find the **Email** provider settings and turn off **Confirm email**.
   (Supabase's own email service only sends to members of your Supabase team, so students would never get the email.)
4. Copy the Project URL and the publishable key into `js/config.js`.
5. Open the site and register. Then run `database/2-make-admin.sql` with your email to become an admin.
6. If you want sample books, run `database/3-sample-books.sql` with your email.

The publishable key can be public. **Never put the secret or service_role key, or the database password, in these files.**

## Files

| File | What it does |
| --- | --- |
| `index.html` | Header, footer and the empty space where pages are drawn |
| `css/style.css` | Colours, fonts and layout |
| `js/config.js` | Address and public key of the database |
| `js/data.js` | Courses, universities and pickup points |
| `js/helpers.js` | Small functions used on many pages |
| `js/art.js` | Book covers and icons |
| `js/database.js` | Reads from and writes to the online database |
| `js/pages/` | One file for each part of the site (home, browse, book, sell, account, chat, orders, admin) |
| `js/main.js` | Chooses which page to show, and live updates |
| `js/lib/supabase.js` | The Supabase library (version 2.120.0), not our code |
| `database/` | SQL files to run in Supabase |

## How to change things

- **Colours:** edit the list at the top of `css/style.css`. Cover colours are at the top of `js/art.js`.
- **Courses, universities, pickup points:** edit the lists at the top of `js/data.js`. A new pickup area also goes in `AREAS`.
- **The 5% fee:** change `COMMISSION` in `js/data.js`, `0.05` in `confirm_handover` in the database, and the "5%" text on the pages.
- **A new page:** write a function that returns HTML, add it to `PAGES` in `js/main.js`, and link to it with `#pagename`.

## Who can do what

The rules are in the database, so they work even if someone changes the website code in their browser.

- Everyone can see books, profiles and reviews.
- Only the buyer and the seller can read their chat. The admin cannot read chats.
- Emails are shown to the other student only while an order is accepted.
- Only the seller can edit a book or accept an order. A sale is finished only when both students confirm.
- Fees and reports can be read by the admin. Sellers also see their own fees.

## Not included yet

- "Forgot password" and email confirmation need an email service (custom SMTP) in Supabase.
- Fee payments are written down by the seller. The site does not take money.
