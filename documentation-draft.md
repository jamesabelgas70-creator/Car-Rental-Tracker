# Car Rental Tracker — Written Documentation (DRAFT)

> Mga `[brackets]` kay kinahanglan pun-an sa members. Ayaw i-submit ang file nga kini; kopyaha sa Word/Docs ug i-export as PDF: `GroupName_PrelimProject.pdf`.

## Cover page
| | |
|---|---|
| Project title | Car Rental Tracker |
| Group name | Code Blooded |
| Members | Leandro Alexis Lolo; Kinlee Dionio; Angel James Abelgas; Imina Karel O. Wating; Chona Marie M. Mamparo  |
| Course and section | ITPFE 1 — Web Systems and Technologies 2, [Section] |
| Instructor | [Instructor name] |
| Date submitted | [Date] |
| Repository | https://github.com/jamesabelgas70-creator/Car-Rental-Tracker |
| Live app | https://jamesabelgas70-creator.github.io/Car-Rental-Tracker/ |
| Video | [Video link] |

## 1. Project overview
**Problem:** [Small car rental owners often track cars, renters and bookings on paper or chat, so double-bookings and wrong totals happen. Confirm/edit in your own words.]

**Users:** Clients who want to rent a car (public page, no login), and the owner and staff of a small car rental business (dashboard, login).

**Solution:** Clients check which cars are free for their dates and send a request, saved as *pending*. Staff log in to approve or reject requests, mark pick-ups and returns (late returns are charged per extra day), manage cars (owner only) and see summary cards (earnings, cars out, fleet utilization, upcoming and pending). Data is kept in a MySQL database (viewable in MySQL Workbench) behind a Node.js + Express REST API.

## 2. Features
| Feature | What the user can do | Owner |
|---|---|---|
| Car management | Add, edit, delete cars with photo upload; maintenance status; view details | Angel James Abelgas |
| Availability check | Pick dates or quick ranges (2/7/14 days); cars show Available/Booked/Maintenance | Angel James Abelgas |
| Renters / bookings | Add, edit, cancel bookings with validation and live fee preview; status lifecycle | Kinlee Dionio |
| Summary | Earnings, cars out, fleet utilization, upcoming and pending | Leandro Alexis Lolo |
| REST API | Express routes for cars and renters | Kinlee Dionio |
| Car photo cards | Real car photos on each card instead of the placeholder | Imina Karel O. Wating |
| Login, database, public page | MySQL, sessions, request flow | Chona Marie M. Mamparo (AI-assisted, see AI_LOG.md) |

## 3. Architecture
### 3.1 Folder structure
```
Car-Rental-Tracker/
├── index.html            staff dashboard (login required)
├── book.html             public booking page
├── login.html            staff login
├── css/style.css
├── cars-image/           catalog car photos
├── images/cars/placeholder.jpg
├── js/
│   ├── shared/rules.js   pure rules used by the browser AND the server
│   ├── model.js          dashboard model (fetch to the API)
│   ├── controller.js     dashboard controller
│   ├── bookModel.js      public page model
│   ├── bookController.js public page controller
│   ├── login.js
│   ├── data/catalog.js
│   ├── helpers/api.js, helpers/format.js
│   └── views/            View, CarListView, CarDetailsView, CarFormView, DateFilterView,
│                         RenterFormView, RentersListView, SummaryView, MessageView, UsersView
├── backend/
│   ├── server.js, db.js, auth.js, seed.js
│   └── routes/           auth, cars, renters, requests, reports, users
└── tests/rules.test.js
```

### 3.2 Data (MySQL schema `car_rental`, created by `backend/db.js`)
- `users (id, username, passwordHash, role)`: role is `owner` or `staff`; passwords are bcrypt hashes.
- `cars (id, name, type, plate, dailyRate, image, status)`: status is `available` or `maintenance` ("rented" is worked out from the bookings).
- `renters (id, carId → cars, name, contact, licensePhoto, startDate, endDate, days, dailyRate, fee, deposit, lateFee, status, returnedOn, createdAt)`: status is `pending`, `approved`, `active`, `returned`, `cancelled` or `rejected`.
- `booking_history (id, renterId → renters, userId → users, action, at)`: who requested, booked, edited, approved, picked up, returned or cancelled each booking. `userId` is empty when the client sent the request.
- `sessions (sid, data, expiresAt)`: logged-in users, so a restart keeps them logged in.
- `login_attempts (ip, count, since)`: wrong passwords, for the 5-tries-per-15-minutes limit.

Relationships: one car has many bookings; one booking has many history rows; one user has many history rows.

Sample car: `{ id: 4, name: "Toyota Vios", type: "Sedan", plate: "ABC 1004", dailyRate: 1900, image: "cars-image/toyota-vios-sedan.png", status: "available" }`. Sample booking: `{ id: 1, carId: 4, name: "Juan Dela Cruz", contact: "09171234567", licensePhoto: "data:image/jpeg;base64,...", startDate: "2026-11-10", endDate: "2026-11-13", days: 3, dailyRate: 1900, fee: 5700, deposit: 0, lateFee: 0, status: "pending" }`.

The browser model keeps a copy in `state = { cars, renters, user }`, loaded from the API.

### 3.3 Responsibilities
- **Shared rules (`js/shared/rules.js`):** pure functions for dates, day counting, overlap, fee, validation, status changes and the summary. Used by the browser and the server.
- **Model:** loads and saves through the API with `fetch`, keeps `state`, prepares data for the views. Never touches the DOM or imports a view.
- **Views:** Each extends `View`, builds markup from the data given (escaping every typed text), and exposes `addHandler...` methods. They never import the model.
- **Controller:** The only file that imports both. It wires each handler to a model call and then a view render, and shows loading and error messages. It builds no HTML.
- **Server:** repeats every check with the same rules, stores data in MySQL, and checks the login on staff routes.

## 4. Views
| View class | Parent element | Handler methods | Owner |
|---|---|---|---|
| CarListView | `.car-list` | addHandlerNew, addHandlerDetails, addHandlerAddRenter | Angel James Abelgas |
| CarDetailsView | `.details-dialog` | addHandlerEdit, addHandlerDelete | Angel James Abelgas |
| CarFormView | `.car-dialog` | addHandlerPhoto, addHandlerSubmit | Angel James Abelgas |
| DateFilterView | `.date-filter` | addHandlerChange, addHandlerQuickRange | Angel James Abelgas |
| RenterFormView | `.renter-dialog` | addHandlerChange, addHandlerSubmit | Kinlee Dionio |
| RentersListView | `.renter-list` | addHandlerEdit, addHandlerDelete, addHandlerAction | Kinlee Dionio |
| SummaryView | `.summary` | addHandlerLogout | Leandro Alexis Lolo |
| MessageView | `.app-message` | (none; render only) | Chona Marie M. Mamparo (AI-assisted) |
| UsersView | `.users-dialog` | addHandlerOpen, addHandlerAdd | Chona Marie M. Mamparo (AI-assisted) |

## 5. Tracing one user action: saving a new booking
1. The user fills the form and presses submit in `RenterFormView.js`; the `addHandlerSubmit` listener reads the form data and calls the handler.
2. `controlSaveRenter(data)` in `controller.js` runs `model.validateRenter(data)`, which uses the shared `validateRenter` and `findConflict` from `rules.js`.
3. If there are errors, `renterFormView.renderErrors(errors)` shows them next to the fields and it stops.
4. Otherwise `model.saveRenter(data)` sends `POST /api/renters`. The server runs the same rules again (400 for bad fields, 409 for an overlap), copies the car's rate, works out days and fee, and inserts the row into MySQL inside a transaction that locks the car's row, so two bookings for the same car can never both pass the overlap check.
5. The model reloads `state` from the API. The controller closes the dialog and calls `renderAll()`, which re-renders the car cards, the bookings list and the summary.
6. If the server cannot be reached or refuses, the message is shown in the form instead, and the dialog stays open.

## 6. Screenshots
[3–5 screenshots with one-line captions. Include one validation error.]

## 7. Testing
| # | What we tested | Input | Expected | Actual | Pass? |
|---|---|---|---|---|---|
| 1 | Empty renter name | name = "" | Error "Renter name cannot be empty." | Error shown | Yes |
| 2 | Invalid contact | "12345" | Error asking for a PH mobile number | Error shown | Yes |
| 3 | Overlapping booking | Same car, overlapping dates | 409, "already booked from..." | 409 with that message | Yes |
| 4 | Return before pick-up | End < start | Error on return date | Error shown | Yes |
| 5 | Duplicate plate | Plate used by another car | 409, "Another car already has this plate number." | Error shown | Yes |
| 6 | Data after reload | Add booking, refresh | Booking still listed (saved in MySQL) | Still listed | Yes |
| 7 | Delete car with bookings | Delete booked car | Blocked with message | "cannot be deleted. Set it to Maintenance instead." | Yes |
| 8 | Fee preview | Vios, 7 days at ₱1,900 | "7 days x ₱1,900 = ₱13,300" | Same | Yes |
| 9 | Day counting | Nov 9 to Nov 10 | 1 day | 1 day | Yes |
| 10 | XSS in a name | `<img src=x onerror=...>` | Shown as text, never run | Shown as text | Yes |
| 11 | Login | Wrong password, then right | 401 message, then dashboard | Same | Yes |
| 12 | Status flow | Approve, Picked up, Returned | Badge changes; earnings count it only once approved | Same | Yes |

Automated: `cd backend && npm test` runs 10 unit tests on the pure rules (all pass). Tests 1 to 12 were also run in a headless browser against the real server.

## 8. Challenges and solutions
| Challenge | How we solved it | What we learned |
|---|---|---|
| [Your own, e.g. date shifting by a day] | [Dates kept as YYYY-MM-DD strings, UTC math in the model] | [..] |

## 9. Individual contributions
| Member | Views and functions written | Commits | Share (%) |
|---|---|---|---|
| Angel James Abelgas | Project setup, base View, CarListView, CarFormView, car CRUD, controller wiring, styling | 18 (accounts jamesabelgas70-creator and james abelgas) | [agree as a group] |
| Kinlee Dionio | RenterFormView, renter flow in the controller, Express REST API | 6 | [agree as a group] |
| Leandro Alexis Lolo | SummaryView, getSummary (fleet utilization), README, draft guide | 7 (accounts Leandro Alexis Lolo and lololeandroalexis) | [agree as a group] |
| Imina Karel O. Wating | Car photo cards: seeded cars point at the photos in `cars-image/` | 1 (account iminakarelw) | [agree as a group] |
| Chona Marie M. Mamparo | MySQL database (`db.js`, `seed.js`), login and staff accounts, public booking page, shared rules and tests, MessageView, UsersView (AI-assisted, see AI_LOG.md) | 1 (account chonamamparo) | [agree as a group] |

Commit counts are from `git shortlog -sne` up to Dec 18, 2026. The share should reflect who wrote and can explain the code, not only commit counts.

Total = 100%. Signatures: ________ ________ ________ ________ ________

## 10. Individual reflections
100–150 words each, written by each member in their own words.

## 11. References and AI use
**Docs/materials:** ITPFE 1 course materials (Weeks 1–5, including the Week 5 View framework), the Prelim Project requirements.md and written documentation template, MDN Web Docs (ES modules, classes, `localStorage`, `FileReader`, `Intl`/date handling, `<dialog>`), and GitHub docs for Git and GitHub Pages.

| Member | AI tool | What you asked it | Files or functions affected |
|---|---|---|---|
| Angel James Abelgas | Claude Code | Checked the project against requirements.md and listed what was missing | None (review only; no files changed) |
| Angel James Abelgas | Claude Code | Asked about AI disclosure rules | None |
| Angel James Abelgas | Claude Code | Drafted this written documentation template from the code | documentation-draft.md (report only, not app code) |
| Angel James Abelgas | Claude Code | Asked to change the git account name for this project to jamesabelgas70-creator, then commit and push | git config only |
| Angel James Abelgas | Claude Code | Asked to improve the app: auto-listed catalog cars (no manual adding), only the cars and renters cards scroll on desktop, a simpler Add Car form (type and model fields instead of the catalog dropdown), and a display that adjusts to the screen ratio | js/data/catalog.js, js/model.js, js/controller.js, js/views/CarFormView.js, js/views/CarListView.js, css/style.css, index.html |
| Angel James Abelgas | Claude Code | Asked for realistic contact number validation | js/model.js (normalizeContact, validateRenter), js/views/RenterFormView.js |
| Angel James Abelgas | Claude Code | Asked to add a gradient and design to the plain background | css/style.css |
| Angel James Abelgas | Claude Code | Asked how to open the app on a phone, why pictures and data were not saved, and how to make the car pictures show on another PC (images directory) | images/cars/, js/model.js |
| Angel James Abelgas | Claude Code | Analyzed the git history to count commits and lines per member for Section 9 | None (read-only git commands; no files changed) |
| Angel James Abelgas | Claude Code | Finalized this Section 11 from requirements.md | documentation-draft.md (report only, not app code) |
| Leandro Alexis Lolo (git user on the PC; confirm) | Claude Code | Car photos on the cards; then the audit and activities 1 to 6 from requirements.md (shared rules, tests, API, MySQL, login, public page) | See AI_LOG.md entries 1 to 9c |

Each member must be able to explain every line listed against their name, including lines written with AI help. Code shown only as AI-assisted above (CSS polish, catalog auto-listing, simplified Add Car form, contact validation) is covered by the rows for Angel James Abelgas.
