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

## Run it

Open `index.html` in a browser. There is nothing to install.

## Demo accounts

Pick a name on the login page, or log in with a demo email and the password `demo1234`.
The emails are `nawshin`, `sams`, `zerin`, `shadman`, `omi` and `admin`, each followed by `@bookloop.demo`.

To try a deal from both sides, open the site in two tabs and log in as a different student in each one.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Header, footer and the empty space where pages are drawn |
| `css/style.css` | Colours, fonts and layout |
| `js/data.js` | Courses, universities, pickup points and sample books |
| `js/helpers.js` | Small functions used on many pages |
| `js/art.js` | Book covers and icons |
| `js/storage.js` | Saving, reading and finding data |
| `js/pages/` | One file for each part of the site (home, browse, book, sell, account, chat, orders, admin) |
| `js/main.js` | Chooses which page to show |

## How to change things

- **Colours:** edit the list at the top of `css/style.css`. Cover colours are at the top of `js/art.js`.
- **Courses, universities, pickup points:** edit the lists at the top of `js/data.js`. A new pickup area also goes in `AREAS`.
- **The 5% fee:** change `COMMISSION` in `js/data.js`, then the "5%" text on the pages.
- **Sample books and accounts:** edit `getSampleData()` in `js/data.js`, then press "Reset demo" on the site.
- **A new page:** write a function that returns HTML, add it to `PAGES` in `js/main.js`, and link to it with `#pagename`.

## Good to know

This is a front-end demo with no server. Everything is saved in the visitor's own browser, so people on different devices do not see each other's books or messages. Do not use a real password.
