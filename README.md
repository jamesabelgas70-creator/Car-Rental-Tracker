# Car Rental Tracker

A web app for a small car rental business, by group **Code Blooded**.
Clients request cars on a public page; the owner and staff log in to approve requests, track pick-ups and returns, manage the fleet and see earnings.

Built with HTML, CSS and vanilla JavaScript (ES modules, Model-View-Controller) on the front end, and Node.js + Express + **MySQL** on the back end.

## Members
- LEANDRO ALEXIS LOLO
- KINLEE DIONIO
- ANGEL JAMES ABELGAS
- IMINA KAREL O. WATING
- CHONA MARIE M. MAMPARO
## Features
**Public page (`/book.html`, no login)**
- Browse cars with photos, rates and a live Available / Booked / Maintenance badge
- Check availability for a date range (quick 2 / 7 / 14-day chips)
- Send a rental request with name, PH mobile number and a photo of their driver's license; it is saved as **pending**

**Staff dashboard (`/`, login required)**
- Summary cards: earnings (approved, active and returned bookings only), cars out today, fleet utilization, upcoming pick-ups and pending requests
- Bookings list with the status lifecycle: **pending → approved → active (picked up) → returned**, or **rejected / cancelled**
- Late returns are marked **overdue** and charged the booked daily rate for each extra day
- Add, edit and cancel bookings (with optional deposit); only cancelled or rejected bookings can be deleted
- Car CRUD with photo upload (owner only); a car with bookings cannot be deleted, set it to **Maintenance** instead
- Every booking shows who handled it last (e.g. "Approved by maria"), from its history in the database
- **Staff accounts** (owner only): add staff who can handle bookings but not change cars or accounts

## Database (MySQL, schema `car_rental`)
Everything is stored in MySQL; nothing is kept in the browser. Open it in **MySQL Workbench**: connect to `localhost:3306` with the user in `backend/.env`, then open the `car_rental` schema. `npm run seed` creates the database and every table.

| Table | Holds | Linked to |
|---|---|---|
| `users` | owner and staff accounts (bcrypt password hashes, role) | |
| `cars` | the fleet: name, type, plate, daily rate, photo, status | |
| `renters` | bookings: customer details, dates, booked rate, fee, deposit, late fee, status | `carId` → `cars` |
| `booking_history` | who did what to each booking, and when (requested, approved, picked up, returned...) | `renterId` → `renters`, `userId` → `users` (empty = the client) |
| `sessions` | who is logged in, so a server restart keeps everyone logged in | the user inside each session |
| `login_attempts` | wrong passwords per IP, for the 5-tries limit | |

## Business rules
- **Days are 24-hour periods:** pick-up Nov 9, return Nov 10 = 1 day; a same-day return = 1 day (minimum).
- **Back-to-back is allowed:** a car returned on Nov 10 can be picked up by someone else on Nov 10.
- Pick-up cannot be in the past or more than a year ahead; a booking is at most 30 days.
- The fee is `days × daily rate`, with the rate **copied at booking time**: changing a car's rate never changes old bookings.
- Pending, approved and active bookings hold the car. Rejected, cancelled and returned ones do not.
- A car's status in the database (`cars.status`) always matches the screens: **available**, **booked** (a pending or approved booking holds it today), **rented** (picked up) or **maintenance** (set by the owner). The server updates it after every change and every hour.
- Every rule lives once in [`js/shared/rules.js`](js/shared/rules.js) and is used by both the browser and the server, so the server never trusts the client.

## Run it
Needs **Node.js 22.9 or newer** and **MySQL 8** (running).

```bash
cd backend
npm install
cp .env.example .env      # then edit .env: SESSION_SECRET, the owner password, and choose a DB_PASSWORD
# In MySQL Workbench (as root): open backend/setup-mysql.sql, put the same DB_PASSWORD in it, run it once
npm run seed              # creates the car_rental database, its tables, the 11 catalog cars and the owner account
npm start                 # http://localhost:3000
```

- Staff dashboard: http://localhost:3000 (redirects to the login page)
- Public booking page: http://localhost:3000/book.html
- Log in with `OWNER_USERNAME` / `OWNER_PASSWORD` from `backend/.env`.

Opening `index.html` straight from the folder (or GitHub Pages) does **not** work any more: the pages need the server for their data.

## Test it
```bash
cd backend
npm test                  # unit tests for the pure rules: dates, day counting, overlap, fee, validation, summary
```

## Roles
| Role | Can do |
|---|---|
| Client (no login) | View cars, check availability, send a request (pending) |
| Staff (login) | Everything with bookings: approve, reject, pick-up, return, cancel, edit, delete; see the summary |
| Owner (login) | Everything staff can, plus add, edit and delete cars |

## API
| Method | Path | Who | Notes |
|---|---|---|---|
| GET | `/api/cars` | public | all cars |
| GET | `/api/availability?start=&end=` | public | each car with `available` |
| POST | `/api/requests` | public | 201 pending booking; 400 bad fields; 409 overlap |
| POST | `/api/login`, `/api/logout`; GET `/api/me` | | 401 wrong login; 429 after 5 wrong passwords in 15 min |
| POST / PUT / DELETE | `/api/cars[/:id]` | owner | 403 for staff; 409 duplicate plate or car has bookings |
| GET / POST / PUT / DELETE | `/api/renters[/:id]` | staff | 409 overlap, or editing/deleting in the wrong status |
| GET | `/api/renters/:id/license` | staff | the driver's license photo as an image (never in the list) |
| PUT | `/api/requests/:id` `{ action }` | staff | `approve`, `reject`, `pickup`, `return`, `cancel` |
| GET | `/api/summary` | staff | the dashboard numbers |
| GET / POST | `/api/users` | owner | list accounts / add a staff account; 409 username taken |

## Folders
```
index.html, book.html, login.html   the three pages
css/style.css
cars-image/                         catalog car photos
images/cars/placeholder.jpg         "No photo yet"
js/
  shared/rules.js                   pure rules, shared with the server
  model.js, controller.js           dashboard (MVC)
  bookModel.js, bookController.js   public page (reuses the dashboard views)
  login.js                          login page
  helpers/ (api.js, format.js)   data/catalog.js   views/
backend/
  server.js, db.js, auth.js, seed.js
  routes/ (auth, cars, renters, requests, reports, users)
tests/rules.test.js
```

## Who did what
| Member | Contribution |
|---|---|
| Angel James Abelgas | Project setup, base View, CarListView, CarFormView, car CRUD, controller wiring, styling |
| Kinlee Dionio | RenterFormView, renter flow in the controller, Express REST API |
| Leandro Alexis Lolo | SummaryView, fleet utilization, README, documentation draft |
| Imina Karel O. Wating | Car photo cards: pointed the seeded cars at the real photos in `cars-image/` ("adding photocards") |
| Chona Marie M. Mamparo | MySQL database, login and staff accounts, public booking page, shared rules and tests, catalog car photos ("adding database", AI-assisted, see AI_LOG.md) |

See [documentation-draft.md](documentation-draft.md) section 9 for commits per member, and [AI_LOG.md](AI_LOG.md) for the work done with AI help.
