# Car Rental Tracker — Project Documentation

## Cover page

**DAVAO ORIENTAL STATE UNIVERSITY**
Faculty of Computing, Engineering, and Technology
ITPFE 1 – Web Systems and Technologies 2
1st Semester, A.Y. 2026–2027

**PROJECT DOCUMENTATION — Car Rental Tracker**

A web app where clients of a small car rental business request cars online, and the owner and staff approve bookings, track pick-ups and returns, and manage the fleet.

**Team members (group: Code Blooded)**

| Name | Role | GitHub username |
| --- | --- | --- |
| Abelgas, Angel James M. | Team lead / repo owner | jamesabelgas70-creator |
| Kinlee, Dionio | Member | HolyChild066 |
| Lolo, Leandro Alexis | Member | lololeandroalexis |
| Wating, Imina Karel | Member | iminakarelw |
| Mamparo, Chona Mari M. | Member | chonamariemamparo2005 |

| Item | Details |
| --- | --- |
| Section | IT3F |
| Repository URL | https://github.com/jamesabelgas70-creator/Car-Rental-Tracker |
| Deployed URL (optional) | [Vercel URL, if deployed] |
| Date submitted | [date] |
| Instructor | Kaarlo Ruy P. Sasiang |

## 1. Project Overview

### 1.1 Problem statement

Small car rental businesses often keep track of their cars, renters and bookings in a notebook or in chat messages. The owner has to check by hand which car is free on which days, so double bookings, forgotten returns and wrong totals happen. Clients also have to message or call just to ask which car is available. Car Rental Tracker puts the fleet, the bookings and the money in one database, checks availability automatically, and lets clients send a request online.

### 1.2 Target users

| User type | What they need to do in the system |
| --- | --- |
| Client (no login) | Browse cars with photos and rates, check which cars are free for their dates, and send a rental request with their name, mobile number and a photo of their driver's license. |
| Staff (login) | Approve or reject requests, mark pick-ups and returns, add, edit and cancel bookings for walk-in customers, and see the summary cards. |
| Owner (login) | Everything staff can do, plus add, edit and delete cars, set a car to maintenance, and create staff accounts. |

### 1.3 Objectives

1. Allow clients to check which cars are free for a date range and send a rental request that is saved as *pending*.
2. Allow staff to move each booking through pending → approved → picked up → returned, with late days charged automatically at the booked rate.
3. Prevent double bookings: the browser and the server use the same overlap rule, and the server locks the car's row while it saves a booking.
4. Allow the owner to manage the fleet (cars with photos, plate numbers, daily rates and maintenance status) and the staff accounts.
5. Show the business at a glance: earnings, cars out today, fleet utilization, upcoming pick-ups and pending requests.

### 1.4 Scope and limitations

The system covers car management, availability checking, online rental requests, the booking status lifecycle, late fees, staff and owner logins, and a summary dashboard. It deliberately does **not** include:

- Online payments: the deposit is only recorded, not collected.
- A mobile app: the web pages are responsive instead.
- Client accounts, email or SMS notifications: clients cannot track or cancel a request online.
- Deleting staff accounts or changing their passwords.
- More than one branch, or any currency other than Philippine pesos.

### 1.5 Tech stack

| Layer | What we used |
| --- | --- |
| Front end | HTML, CSS, vanilla JavaScript (ES modules) |
| CSS framework (if any) | None: hand-written CSS with media queries (`css/style.css`) |
| Server | Node.js 22.9+, Express 5 (ES modules) |
| Database | MySQL 8 with the `mysql2` package (local, viewed in MySQL Workbench); TiDB Cloud (MySQL-compatible) for the online version |
| Authentication | `bcryptjs` password hashes + `express-session` (sessions saved in MySQL) |
| Other packages | `cors`; Node's built-in `node:test` for unit tests and `--env-file` for `.env`; Vercel (`vercel.json`, `api/index.js`) for deployment |

## 2. System Features

| # | Feature | Description | Activity |
| --- | --- | --- | --- |
| 1 | Car cards with photos | Every car shows its photo, type, plate, daily rate and an Available / Booked / Maintenance badge. | 1 |
| 2 | Booking form with inline errors | Add or edit a booking; each wrong field shows its message right under it, with a live fee preview ("7 days x ₱1,900 = ₱13,300"). | 1, 2 |
| 3 | Availability check | Pick a date range, or a quick 2 / 7 / 14-day chip; cars that are taken show the date they are free again. | 2, 3 |
| 4 | Car management | The owner adds, edits and deletes cars with a photo upload, and can set a car to Maintenance. A car with bookings cannot be deleted. | 3 |
| 5 | Summary cards | Earnings, cars out today, fleet utilization, upcoming pick-ups and pending requests. | 3 |
| 6 | REST API | Express routes for cars, bookings, requests, summary, users and login, with proper status codes. | 5 |
| 7 | Public rental request page | Clients use `book.html` (no login) to check dates and send a request with their license photo; it is saved as *pending*. | 5, 6 |
| 8 | Booking status lifecycle | Approve, Reject, Picked up, Returned and Cancel buttons; late returns show *overdue* and are charged per extra day. | 5 |
| 9 | Staff and owner login | Login and logout with sessions; 5 wrong passwords from one IP lock it out for 15 minutes. | 6 |
| 10 | Staff accounts | The owner creates staff accounts; staff can handle bookings but cannot change cars or accounts. | 6 |
| 11 | Booking history | Each booking shows who handled it last, e.g. "approved by maria", saved in the `booking_history` table. | 6 |

## 3. Activity 1 — Web Essentials and Modern JavaScript

**Syllabus coverage:** Weeks 2–3

**Git tag:** `activity-1` **Commit link:** https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/33109691a8bc2867e3a73c9c132bde5b2c89bc86 [create the tag on this commit]

### 3.1 Requirements checklist

| Requirement | Done (Yes/No) | Where in the code (file) |
| --- | --- | --- |
| Semantic HTML5 pages: list, detail, create/edit form, login/register | Yes | `index.html` (car list and bookings list), `book.html`, `login.html`; detail dialog in `js/views/CarDetailsView.js`; create/edit forms in `js/views/CarFormView.js` and `js/views/RenterFormView.js`. Pages use `header`, `main`, `section`, `form` and `dialog`. |
| Responsive CSS | Yes | `css/style.css` (media queries at 600 px, 768 px and 1280 px, plus `prefers-reduced-motion`) |
| At least one image and one `<video>` or `<audio>` element, with alt text or captions | No | Images with alt text: `js/views/CarListView.js`, `js/views/CarDetailsView.js`, `cars-image/`. There is no `<video>` or `<audio>` element yet. |
| JavaScript loaded as ES modules (`type="module"`) | Yes | `index.html`, `book.html`, `login.html` |
| ES6+ syntax: let/const, arrow functions, template literals, destructuring, import/export | Yes | `js/shared/rules.js`, `js/model.js`, `js/controller.js`, `js/views/*.js` |
| Form prevalidation with inline error messages | Yes | `renderErrors` in `js/views/RenterFormView.js`, `js/views/CarFormView.js`, `js/views/DateFilterView.js`; forms use `novalidate` so our own messages show |

### 3.2 What we built

This activity gave the system its pages and its look. The staff dashboard (`index.html`) shows the car cards, the date filter, the bookings list and the summary; `login.html` is the login form. Each car card shows a real photo of the car, its type, plate, daily rate and a status badge. The layout is one column on a phone and grows to two and three columns on wider screens.

All JavaScript is loaded as ES modules, so each file imports only what it needs. The booking and car forms check the input before anything is saved: a missing name, a wrong mobile number or a return date before the pick-up date shows a red message right under that field, and the form stays open with what the user typed.

### 3.3 Media used

| Media file | Type and format | Why this format |
| --- | --- | --- |
| `cars-image/toyota-vios-sedan.png` (and 6 other `.png` car photos) | Image, PNG | Cut-out car photos on a plain background; PNG keeps the edges sharp. |
| `cars-image/honda-brv.jpg`, `toyota-wigo.jpg`, `hyundai-accent-sedan.jpg`, `toyota-innova.jpeg` | Image, JPEG | Ordinary photos; JPEG keeps them small. |
| `images/cars/placeholder.jpg` | Image, JPEG | "No photo yet" picture for a car without a photo. |
| Uploaded car and license photos | Image, JPEG data URL | Resized in the browser (`js/helpers/photo.js`) to JPEG at 80% quality, so each one stays under 300 KB in the database. |
| [video or audio file still to add] | [e.g. MP4 with captions] | [needed for the media requirement] |

### 3.4 Key code

```javascript
// js/views/CarListView.js
_generateCard(car) {
  const { isPublic = false } = this._data;
  const reason = car.maintenance ? 'Under maintenance'
    : car.needsDates ? 'Pick valid dates first' : 'Booked for these dates';
  const disabled = car.canBook ? '' : `disabled title="${reason}"`;
  const name = escapeHtml(car.name);

  return `
    <li class="car ${car.booked || car.maintenance ? 'is-booked' : ''}" data-id="${car.id}">
      <div class="car-media">
        <img class="car-photo" src="${escapeHtml(car.image || PLACEHOLDER)}"
             alt="${name}" loading="lazy" />
        ${this._badge(car)}
      </div>
      <div class="car-body">
        <h3 class="car-name">${name}</h3>
        <p class="car-rate"><strong>${formatPeso(car.dailyRate)}</strong> /day</p>
        ${car.availableAgain
          ? `<p class="car-again">Available again on ${formatDate(car.availableAgain)}</p>` : ''}
        <button type="button" class="btn btn-primary btn-add-renter" ${disabled}>
          ${isPublic ? 'Request this car' : 'Rent Now'}
        </button>
      </div>
    </li>`;
}
```

**Explanation:**

- `const { isPublic = false } = this._data;` uses destructuring with a default value: the public page passes `isPublic: true`, the dashboard does not.
- `reason` and `disabled` use the ternary operator to explain why the Rent button is off (maintenance, no valid dates, or already booked) in its tooltip.
- `escapeHtml(car.name)` turns `<` and `>` into safe text, so a car name can never run as code when it is put into HTML.
- The whole card is one template literal. `${...}` puts in the values, and nested ternaries add the badge, the "Available again" line and the right button label.
- The `<img>` always has `alt` set to the car's name, and `loading="lazy"` loads photos only when they scroll into view. A car without a photo uses `PLACEHOLDER`.

### 3.5 Screenshots

[Insert screenshot: the dashboard with the car cards on a laptop screen, and the same page on a phone]

**Figure 1.** The car cards with photos, rates and status badges, on desktop and on a phone.

### 3.6 Challenges and solutions

| Challenge we met | How we solved it |
| --- | --- |
| The car photos did not show: the folder was named "Cars image" with spaces and mixed capitals, so the paths did not match. | Renamed the folder to `cars-image/` with lowercase, hyphenated file names and pointed the catalog at them. |
| Photos of different sizes were stretched or cut off on the cards. | Used `object-fit: contain` on a white background so every car fits its box. |
| [Add a challenge your team met in this activity] | [How you solved it] |

## 4. Activity 2 — Client-side Application Logic

**Syllabus coverage:** Week 4

**Git tag:** `activity-2` **Commit link:** https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/9192e1bbdf85bf15690b6cb54257567825029fa0 [create the tag on this commit]

### 4.1 Requirements checklist

| Requirement | Done (Yes/No) | Where in the code (file) |
| --- | --- | --- |
| Business rules written as pure functions in their own module (no DOM code) | Yes | `js/shared/rules.js` (also runs on the server, which has no DOM) |
| Functions validate inputs and throw errors for invalid values | Partly | The validators in `js/shared/rules.js` return an errors object (`{ field: message }`) instead of throwing. `api()` in `js/helpers/api.js` throws an `ApiError` when the server refuses. |
| UI catches errors with try/catch and shows a message | Yes | `js/controller.js` (`saveFrom`, `controlDeleteCar`, `controlRenterAction`, `init`), `js/bookController.js`; messages shown by `js/views/MessageView.js` and each form's `renderErrors` |
| Money formatted with Intl.NumberFormat (PHP) | Partly | `formatPeso` in `js/shared/rules.js` uses `toLocaleString('en-PH')`, which uses Intl inside, not `new Intl.NumberFormat` directly |
| Dates formatted with Intl.DateTimeFormat | Partly | `formatDate` in `js/shared/rules.js` and `js/helpers/format.js` uses `toLocaleDateString('en-US', { timeZone: 'UTC' })`, which uses Intl inside |

### 4.2 What we built

We moved every rental rule into one module, `js/shared/rules.js`: counting days, checking whether two bookings overlap, working out the fee and the late fee, checking the forms, and computing the summary numbers. Every function there only uses its arguments: no DOM, no `fetch`, no database. Because of that, the same file is imported by the browser and by the server, so both apply exactly the same rules.

A day is a 24-hour period, like real rental companies: pick-up Nov 9 and return Nov 10 is 1 day. Back-to-back bookings are allowed, so a car returned on Nov 10 can be picked up by someone else on Nov 10. The fee is days times the daily rate, and the rate is copied when the booking is made, so changing a car's rate later never changes old bookings. Dates are kept as `YYYY-MM-DD` strings and calculated in UTC, so the computer's time zone can never shift a day.

### 4.3 Pure functions

Our validators do not throw: they return an object of error messages, and an empty object means the input is valid. The last column lists when each one reports an error.

| Function | Inputs | Returns | Throws an error when |
| --- | --- | --- | --- |
| `getDays` | `startDate`, `endDate` (`YYYY-MM-DD`) | Number of days, at least 1 | Does not throw: a same-day return counts as 1 day |
| `overlaps` | Start and end of booking A and booking B | `true` / `false` | Does not throw |
| `findConflict` | All bookings, `carId`, dates, `{ ignoreId }` | The booking that holds the car on those days, or `undefined` | Does not throw: `undefined` means the car is free |
| `validateDates` | `startDate`, `endDate`, `{ original, day }` | `{ startDate?, endDate? }` messages | Reports an error when a date is missing, the pick-up is in the past or over a year ahead, the return is before the pick-up, or the booking is longer than 30 days |
| `validateRenter` | Form data, `{ cars, original }` | `{ field: message }` | Reports an error when the name is empty, the number is not a PH mobile, the license photo is missing, the deposit is invalid, or the car is under maintenance |
| `validateCar` | Car form data | `{ field: message }` | Reports an error when the type is not in the list, the model is empty, the plate has wrong characters, the rate is not a whole number above 0, or the photo is not an image |
| `priceFor` | Booking dates and car, original booking | `{ days, dailyRate, fee }` | Does not throw: keeps the old rate when editing the same car |
| `lateFee` | Booking, return day | Extra pesos for each late day | Does not throw: returns 0 when on time |
| `computeSummary` | Cars, bookings | Earnings, cars out, utilization, upcoming, pending | Does not throw: utilization is 0 when there are no cars |

### 4.4 Why client-side validation is not enough

Anything in the browser can be changed by the user: they can edit our JavaScript in the developer tools, or skip the page and send a request straight to the API with a tool like Postman. So browser checks only help honest users see their mistakes quickly. The server must repeat every check itself: our routes import the same `rules.js`, answer 400 for a bad field and 409 for an overlap, and check the login and role on every staff route. The server also locks the car's row while saving, because two clients could send bookings for the same car at the same moment.

### 4.5 Key code

```javascript
// js/shared/rules.js
const DAY_MS = 24 * 60 * 60 * 1000;

const toUTC = function (date) {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};

const daysBetween = (startDate, endDate) => (toUTC(endDate) - toUTC(startDate)) / DAY_MS;

// 24-hour periods: Nov 9 to Nov 10 = 1 day. Same-day return = 1 day (the minimum).
export const getDays = (startDate, endDate) => Math.max(1, daysBetween(startDate, endDate));

// The day the car is free again
export const freeFrom = (startDate, endDate) => (endDate > startDate ? endDate : addDays(startDate, 1));

// Back-to-back is allowed: a car returned on Nov 10 can be picked up again on Nov 10
export const overlaps = (startA, endA, startB, endB) =>
  startA < freeFrom(startB, endB) && startB < freeFrom(startA, endA);

export const findConflict = (renters, carId, startDate, endDate, { ignoreId = null, day = today() } = {}) =>
  renters.find(
    r =>
      r.carId === carId &&
      r.id !== ignoreId &&
      BLOCKING.includes(r.status) &&
      overlaps(startDate, endDate, r.startDate, heldUntil(r, day))
  );
```

**Explanation:**

- `toUTC` splits `'2026-11-10'` into numbers with destructuring and turns it into milliseconds at UTC midnight, so the time zone never moves the date.
- `daysBetween` subtracts two dates and divides by the milliseconds in one day.
- `getDays` uses `Math.max(1, ...)` so a same-day rental still costs 1 day.
- `freeFrom` gives the day the car is free again: the return date, or the next day for a same-day rental.
- `overlaps` says two bookings clash when each one starts before the other frees the car. Because it uses `<` and not `<=`, a return and a pick-up on the same day do not clash.
- `findConflict` looks through the bookings for one on the same car (`carId`), that is not the booking being edited (`ignoreId`), that still holds the car (`BLOCKING` = pending, approved, active) and that overlaps the dates. `heldUntil` keeps an overdue car held through today.

### 4.6 Screenshots

[Insert screenshot: the booking form showing an inline error, e.g. "Return date cannot be before the pick-up date.", and the live fee preview]

**Figure 2.** The booking form with an inline error and the fee preview in pesos.

### 4.7 Challenges and solutions

| Challenge we met | How we solved it |
| --- | --- |
| Dates shifted back one day: `toISOString()` gives UTC, which is yesterday before 8 AM in the Philippines. | `today()` builds the date from local date parts, and all date math is done in UTC. |
| We first counted both dates (Nov 9 to Nov 10 = 2 days), which charged one day too many. | Changed to 24-hour periods in `getDays`, like real rental companies, and added a unit test for it. |
| People type mobile numbers in many forms (`0917 123 4567`, `+63 917...`). | `normalizeContact` turns every form into one saved form, `09XXXXXXXXX`, before it is checked. |

## 5. Activity 3 — Web Application Design with MVC

**Syllabus coverage:** Week 5

**Git tag:** `activity-3` **Commit link:** https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/33109691a8bc2867e3a73c9c132bde5b2c89bc86 [create the tag on this commit]

### 5.1 Requirements checklist

| Requirement | Done (Yes/No) | Where in the code (file) |
| --- | --- | --- |
| model.js holds the application state | Yes | `js/model.js` (`state = { cars, renters, user, users }`); `js/bookModel.js` for the public page |
| controller.js connects the model and the views | Yes | `js/controller.js`, `js/bookController.js` |
| Base View class (render, renderError, renderSpinner) extended by every view | Partly | `js/views/View.js` has `render` and `_clear` only. Errors are shown by each view's `renderErrors` / `renderError`, and loading by `MessageView.renderLoading` (`js/views/MessageView.js`), which does not extend `View`. |
| Publisher–subscriber: views expose addHandler… methods; views never call the model | Yes | `addHandler...` methods in `js/views/*.js`; wired in `init()` in `js/controller.js`. Views import only `View.js` and the helpers. |
| Targeted DOM updates that keep form input state | Yes | `setDates`, `setLimits`, `renderPreview`, `renderErrors` in `js/views/RenterFormView.js` and `js/views/DateFilterView.js` change single elements instead of re-rendering the form |

### 5.2 What we built

We split the front end into a model, views and a controller. The model (`model.js`) keeps the data in one `state` object and prepares it for the screens; it never touches the page. Each view is a class that extends the base `View` and only knows how to draw its part of the page and how to listen for clicks. The controller (`controller.js`) is the only file that imports both: when a view reports an event, the controller asks the model to do the work and then tells the views to render again.

The public booking page reuses the same views (car cards, date filter, booking form) with its own small model and controller. While a user types in a form, the views only change the pieces that need it (the date limits, the fee preview, the error under a field), so nothing the user typed is lost.

### 5.3 Folder structure

```text
js/
  model.js              dashboard model (state + fetch through the API)
  controller.js         dashboard controller
  bookModel.js          public page model
  bookController.js     public page controller
  login.js              login page
  shared/rules.js       pure rules (browser + server)
  data/catalog.js       the 11 catalog cars
  helpers/
    api.js              fetch wrapper, ApiError
    format.js           escapeHtml, formatDate, formatPeso
    photo.js            resize uploaded photos
  views/
    View.js
    CarListView.js
    CarDetailsView.js
    CarFormView.js
    DateFilterView.js
    RenterFormView.js
    RentersListView.js
    SummaryView.js
    UsersView.js
    MessageView.js
```

### 5.4 Classes and modules

| Class / module | Extends | Responsibility |
| --- | --- | --- |
| View | — | Base class: `render(data)` stores the data, builds the markup and puts it in `_parentElement` |
| CarListView | View | Car cards with photo, rate and badge; handlers for Add car, View Details, Rent Now |
| CarDetailsView | View | Details dialog of one car and its bookings; handlers for Edit and Delete |
| CarFormView | View | Add / edit car form with photo upload and inline errors |
| DateFilterView | View | Pick-up and return dates, quick 2 / 7 / 14-day chips |
| RenterFormView | View | Add / edit booking form, live fee preview, inline errors |
| RentersListView | View | Bookings list with status badges and Approve / Reject / Picked up / Returned / Cancel buttons |
| SummaryView | View | Summary cards, logged-in user, Logout button |
| UsersView | View | Staff accounts dialog (owner only) |
| MessageView | — | Banner for loading, error and success messages; moves to the login page |
| `model.js` | — | Application state, loads and saves through the API, prepares data for the views |
| `controller.js` | — | Connects view events to model calls and renders the views |
| `helpers/api.js` (ApiError) | Error | Every `fetch` to the server; turns error answers into an `ApiError` with status and field errors |

### 5.5 Publisher–subscriber flow

Saving a new booking: user submits the booking form → `RenterFormView.addHandlerSubmit` → `controlSaveRenter(data)` in the controller → `model.validateRenter(data)` (if there are errors: `renterFormView.renderErrors(errors)` and stop) → `model.saveRenter(data)` → `POST /api/renters` → `model.loadState()` → `renterFormView.close()` → `renderAll()` → `CarListView.render`, `RentersListView.render`, `SummaryView.render`.

### 5.6 Key code

```javascript
// js/views/View.js
export default class View {
  _parentElement;
  _data;

  render(data) {
    this._data = data;
    const markup = this._generateMarkup();
    this._clear();
    this._parentElement.insertAdjacentHTML('afterbegin', markup);
  }

  _clear() {
    this._parentElement.innerHTML = '';
  }
}

// js/views/RenterFormView.js (publisher)
addHandlerSubmit(handler) {
  this._parentElement.addEventListener('submit', e => {
    e.preventDefault();
    handler(this.getData());
  });
}

// js/controller.js (subscriber)
const controlSaveRenter = async function (data) {
  const errors = model.validateRenter(data);
  renterFormView.renderErrors(errors);
  if (model.hasErrors(errors)) return;
  if (!(await saveFrom(renterFormView, () => model.saveRenter(data)))) return;
  renterFormView.close();
  renderAll();
};

renterFormView.addHandlerSubmit(controlSaveRenter); // inside init()
```

**Explanation:**

- `View` is the parent of every view. `render(data)` saves the data, asks the child class for its HTML (`_generateMarkup`), clears the old content and inserts the new markup. Each child class only sets `_parentElement` and writes `_generateMarkup`.
- `addHandlerSubmit` is the publisher: the view listens for the form's submit event, stops the page from reloading (`preventDefault`), and passes the form data to whatever function it was given. It does not know what happens next.
- `controlSaveRenter` is the subscriber. It validates through the model, shows the errors through the view, and stops if any field is wrong. Otherwise `saveFrom` disables the submit button, calls `model.saveRenter`, and shows a server error inside the form if the save fails.
- When the save works, the dialog closes and `renderAll()` redraws the cards, the bookings list and the summary with the new data.
- The last line, run once in `init()`, connects the two: the view never imports the model, and the model never imports a view.

### 5.7 Screenshots

[Insert screenshot: the dashboard with the bookings list, status buttons and summary cards after a booking was saved]

**Figure 3.** The dashboard after saving a booking: the list, the car badge and the summary all update.

### 5.8 Challenges and solutions

| Challenge we met | How we solved it |
| --- | --- |
| Members first wrote separate views with different names (`AddCarView`, `RentalFormView`, `RentalsListView`), so the controller and model used different words for the same thing. | Merged add and edit into one `CarFormView`, and renamed the others to `RenterFormView` and `RentersListView` to match `controlSaveRenter` and `getRenterList`. |
| Re-rendering the whole booking form on every date change erased what the user had typed. | Added targeted updates (`setDates`, `setLimits`, `renderPreview`) that change one element and only write a value that really changed. |

## 6. Activity 4 — Consolidation and Review

**Syllabus coverage:** Week 6

**Git tag:** `activity-4` **Commit link:** https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/9192e1bbdf85bf15690b6cb54257567825029fa0 [create the tag on this commit]

### 6.1 Requirements checklist

| Requirement | Done (Yes/No) | Where in the code (file) |
| --- | --- | --- |
| No DOM code in the logic module | Yes | `js/shared/rules.js` (it also runs in Node, where there is no DOM) |
| No model calls inside views | Yes | `js/views/*.js` import only `View.js` and `js/helpers/` |
| No stray global variables | Yes | Every file is an ES module; the only shared data is `state` in `js/model.js` |
| One responsibility per module; consistent naming | Yes | `addHandler...` in views, `control...` in the controller, `render...` for drawing, `validate...` for checks; one view per part of the page |
| Problems found are fixed and recorded below | Yes | Table 6.3 and `AI_LOG.md` entry 2 |

### 6.2 What we built

We reviewed the whole project against the MVC rules and basic security, listed every problem we found, then fixed them one by one. The biggest change was moving all the rental rules out of the model into `js/shared/rules.js`, so the browser and the server share one copy and the server no longer trusts the browser.

We also fixed problems that would have hurt real users: names were put into the page without escaping (so a name could run as code), the server shared the whole project folder, days were counted one too many, and earnings included requests nobody had approved. Unit tests in `tests/rules.test.js` now check the rules (`npm test`).

### 6.3 Review findings (before and after)

| Principle checked | Problem found | Fix applied | Commit |
| --- | --- | --- | --- |
| Security: escape user text | Names and plates were inserted with `innerHTML`, so `<img src=x onerror=...>` would run (XSS). | `escapeHtml` on every typed value in the views; `MessageView` uses `textContent`. | [9192e1b](https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/9192e1bbdf85bf15690b6cb54257567825029fa0) |
| Security: expose only what is needed | The server shared the whole project folder, including `backend/.env` and the data. | Only `css/`, `js/`, `images/`, `cars-image/` and the three pages are served. | [9192e1b](https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/9192e1bbdf85bf15690b6cb54257567825029fa0) |
| One copy of each rule; server never trusts the client | Date, fee and overlap checks lived only in the browser model. | Moved to `js/shared/rules.js`, imported by the browser and the server. | [9192e1b](https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/9192e1bbdf85bf15690b6cb54257567825029fa0) |
| Correct business rules | Both dates were counted (Nov 9 to 10 = 2 days), and earnings counted pending requests. | `getDays` uses 24-hour periods; earnings only count approved, active and returned bookings (`EARNING`). | [9192e1b](https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/9192e1bbdf85bf15690b6cb54257567825029fa0) |
| Queries work on every database we use | The bookings list query failed on TiDB Cloud (a subquery inside `JOIN ... ON`). | Rewrote it as a grouped subquery joined on `renterId`. | [5aab7f7](https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/5aab7f79c2a9105486b2a302a968e2533e2b2381) |

### 6.4 Key code

```javascript
// js/helpers/format.js
// Text typed by people must go through this before it is put into HTML,
// or a name like <img src=x onerror=alert(1)> would run as code (XSS).
export const escapeHtml = value =>
  String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');

// backend/server.js
// Only these folders are public. Never the whole project: it holds backend/.env.
for (const folder of ['css', 'js', 'images', 'cars-image']) {
  app.use(`/${folder}`, express.static(path.join(rootDir, folder)));
}
```

**Explanation:**

- `escapeHtml` takes any value; `?? ''` turns `null` or `undefined` into an empty string so it never crashes.
- Each `replaceAll` swaps a character that has meaning in HTML for its safe code. `&` goes first, so the `&` inside the other codes is not replaced again.
- After this, the browser shows `<img ...>` as plain text instead of running it.
- The `for...of` loop serves only four folders with `express.static`, each under its own path. The pages themselves are sent by separate routes, so files like `backend/.env` can never be downloaded.

### 6.5 Screenshots

[Insert screenshot: a booking whose name is `<img src=x onerror=alert(1)>`, shown as plain text in the bookings list]

**Figure 4.** A booking name with HTML in it is shown as text and never runs.

### 6.6 Challenges and solutions

| Challenge we met | How we solved it |
| --- | --- |
| Moving the rules into a shared file meant the server (Node) and the browser had to load the same file. | Wrote `rules.js` with no DOM and no browser-only code, and used ES modules on both sides (`"type": "module"` in `package.json`). |
| We had no way to know whether a fix broke another rule. | Added 12 unit tests with Node's built-in `node:test` (`npm test`). |

## 7. Activity 5 — Node.js and Express

**Syllabus coverage:** Weeks 7–8

**Git tag:** `activity-5` **Commit link:** https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/b872e36cc78727a6ca9efc7f9847dfab5596d92d [create the tag on this commit]

### 7.1 Requirements checklist

| Requirement | Done (Yes/No) | Where in the code (file) |
| --- | --- | --- |
| Express server (ES modules) serves the front end with express.static | Yes | `backend/server.js` |
| REST API under /api, routes grouped with express.Router | Yes | `backend/routes/auth.js`, `cars.js`, `renters.js`, `requests.js`, `reports.js`, `users.js` |
| Full CRUD on the main resource with correct verbs and status codes | Yes | `backend/routes/cars.js` and `backend/routes/renters.js` (200, 201, 204, 400, 401, 403, 404, 409) |
| Middleware: express.json(), request logger, 404 handler, error-handling middleware | Partly | `backend/server.js` has `express.json()`, the `/api` 404 handler and the error handler. There is no request logger yet. |
| Async route handlers with async/await | Yes | Every route in `backend/routes/`; Express 5 sends a rejected promise to the error handler |
| Front-end model loads and saves data with fetch | Yes | `js/helpers/api.js`, used by `js/model.js` and `js/bookModel.js` |
| requests.http tests every endpoint, including failure cases | No | No `requests.http` file yet. Rules are tested in `tests/rules.test.js`; endpoints were tested in the browser. |

### 7.2 What we built

We added a Node.js server with Express. It serves the three pages and the front-end folders, and it offers a REST API under `/api`. Each group of routes is its own `express.Router` file: cars, bookings (renters), client requests, the summary, staff accounts and login. Every route is an `async` function, checks the input with the shared rules, and answers with the right status code: 201 when something is created, 204 after a delete, 400 for a wrong field, 404 when the record does not exist, and 409 when the action clashes with existing data (an overlap, a taken plate, a car that still has bookings).

On the front end, the model no longer keeps the data in the browser. `helpers/api.js` sends every request with `fetch`, turns error answers into an `ApiError`, and the controller shows the message in the form or in the banner.

### 7.3 API endpoints

| Method | Endpoint | Auth? | Request body | Success | Errors |
| --- | --- | --- | --- | --- | --- |
| GET | /api/cars | No | — | 200 | — |
| GET | /api/cars/:id | No | — | 200 | 404 |
| POST | /api/cars | Owner | `{ type, name, plate, dailyRate, image, status }` | 201 | 400, 401, 403, 409 |
| PUT | /api/cars/:id | Owner | `{ type, name, plate, dailyRate, image, status }` | 200 | 400, 401, 403, 404, 409 |
| DELETE | /api/cars/:id | Owner | — | 204 | 401, 403, 404, 409 |
| GET | /api/renters | Staff | — | 200 | 401 |
| POST | /api/renters | Staff | `{ carId, name, contact, licensePhoto, startDate, endDate, deposit }` | 201 | 400, 401, 409 |
| PUT | /api/renters/:id | Staff | same as POST | 200 | 400, 401, 404, 409 |
| DELETE | /api/renters/:id | Staff | — | 204 | 401, 404, 409 |
| GET | /api/renters/:id/license | Staff | — | 200 (image) | 401, 404 |
| GET | /api/availability?start=&end= | No | — | 200 | 400 |
| POST | /api/requests | No | `{ carId, name, contact, licensePhoto, startDate, endDate }` | 201 | 400, 409 |
| PUT | /api/requests/:id | Staff | `{ action }`: approve, reject, pickup, return, cancel | 200 | 400, 401, 404, 409 |
| GET | /api/summary | Staff | — | 200 | 401 |
| GET / POST | /api/users | Owner | POST: `{ username, password }` | 200 / 201 | 400, 401, 403, 409 |
| POST | /api/login | No | `{ username, password }` | 200 | 400, 401, 429 |
| POST | /api/logout | — | — | 204 | — |
| GET | /api/me | — | — | 200 | 401 |

### 7.4 Middleware order

1. `cors()` — adds the CORS headers.
2. `express.json({ limit: '1mb' })` — parses JSON request bodies into `req.body`. It must run before the routes, or `req.body` is empty. The limit is 1 MB because photos are sent as data URLs.
3. `express.static` for `css/`, `js/`, `images/`, `cars-image/` — sends the front-end files. It runs before the database and session middleware, so loading a CSS file never touches the database.
4. `ensureDb` — makes sure the database and tables exist before any route uses them (needed on Vercel, where the server starts cold).
5. `express-session` with our `MySqlSessionStore` — reads the login cookie and loads `req.session` from MySQL. It must come before the routes so `requireLogin` and `requireOwner` can check who is logged in.
6. The API routers (`/api`, `/api/cars`, `/api/renters`, `/api/requests`, `/api/users`), with `requireLogin` / `requireOwner` on the protected routes.
7. The `/api` 404 handler — after all routers, so only paths that no router matched get "Not found."
8. The page routes (`/`, `/login.html`, `/book.html`) — the dashboard is only sent to a logged-in user.
9. The error-handling middleware (four arguments) — last, so it catches errors from everything above: 400 for invalid JSON, 413 for a body that is too large, otherwise 500.

### 7.5 Key code

```javascript
// backend/routes/cars.js
const router = Router();

// GET /api/cars/:id (public)
router.get('/:id', async (req, res) => {
  const car = await getCar(Number(req.params.id));
  if (!car) return res.status(404).json({ error: 'Car not found.' });
  res.json(car);
});

// POST /api/cars (owner)
router.post('/', requireOwner, async (req, res) => {
  const body = req.body ?? {};
  const problem = await check(body);
  if (problem) return res.status(problem.status).json({ errors: problem.errors });
  try {
    const { insertId } = await sql('INSERT INTO cars SET ?', [buildCar(body)]);
    await syncCarStatuses();
    res.status(201).json(await getCar(insertId));
  } catch (err) {
    if (isDuplicate(err)) return res.status(409).json(DUPLICATE);
    throw err;
  }
});

// DELETE /api/cars/:id (owner). Refused while any booking points at the car.
router.delete('/:id', requireOwner, async (req, res) => {
  const id = Number(req.params.id);
  if (!(await getCar(id))) return res.status(404).json({ error: 'Car not found.' });
  if (await first('SELECT 1 FROM renters WHERE carId = ? LIMIT 1', [id])) {
    return res.status(409).json({ error: 'This car has bookings, so it cannot be deleted. Set it to Maintenance instead.' });
  }
  await sql('DELETE FROM cars WHERE id = ?', [id]);
  res.status(204).end();
});
```

**Explanation:**

- `Router()` groups the car routes; `server.js` mounts them at `/api/cars`, so `'/:id'` here means `/api/cars/:id`.
- `GET /:id` turns the id from the URL into a number, loads the car, and answers 404 if it does not exist, otherwise the car as JSON (200).
- `POST /` runs `requireOwner` first, so only the owner gets past it. `check(body)` runs the shared `validateCar` and the plate check; a problem returns 400 or 409 with the field errors.
- The insert uses a `?` placeholder, so `mysql2` escapes the values (no SQL injection). Then the car's status is synced and the new car is sent back with 201.
- If two requests add the same plate at once, the `UNIQUE` column makes MySQL refuse the second, and we turn that error into 409. Any other error is re-thrown to the error-handling middleware.
- `DELETE /:id` returns 404 for a missing car, 409 if any booking still uses it (its history must stay), and 204 with no body after a delete.

### 7.6 Screenshots

[Insert screenshot: a request and its JSON answer, e.g. `GET /api/cars` in the browser or a REST client, and a 409 error from deleting a car that has bookings]

**Figure 5.** The cars API returning JSON, and a 409 error for a car that still has bookings.

### 7.7 Challenges and solutions

| Challenge we met | How we solved it |
| --- | --- |
| Our first API used Express 4, which does not pass errors from async routes to the error handler, so a failed database query could leave a request hanging. | Moved to Express 5, which passes a rejected promise to the error-handling middleware. |
| GitHub Pages only hosts static files, so the live link stopped working once the pages needed the server. | Added `vercel.json` and `api/index.js` so the same Express app runs on Vercel. |
| A car photo sent as a data URL could be bigger than `express.json()`'s default 100 KB limit. | Resized photos in the browser (`js/helpers/photo.js`, max 300 KB) and raised the JSON limit to 1 MB. |

## 8. Activity 6 — Database and Basic Auth

**Syllabus coverage:** Self-directed (not covered in lecture)

**Git tag:** `activity-6` **Commit link:** https://github.com/jamesabelgas70-creator/Car-Rental-Tracker/commit/5aab7f79c2a9105486b2a302a968e2533e2b2381 [create the tag on this commit]

### 8.1 Requirements checklist

| Requirement | Done (Yes/No) | Where in the code (file) |
| --- | --- | --- |
| Data stored in a real database and survives a server restart | Yes | MySQL, `backend/db.js` (logins too: `sessions` table) |
| At least two related entities (users + main resource) | Yes | `users`, `cars`, `renters`, `booking_history` with foreign keys, in `backend/db.js` |
| Seed script fills the database with sample data | Yes | `backend/seed.js` (`npm run seed`): 11 catalog cars and the owner account |
| Register and login; passwords hashed with bcrypt | Yes | Login: `backend/routes/auth.js`. Accounts are registered by the owner (no public sign-up, since only staff log in): `backend/routes/users.js`. Hashing with `bcryptjs`: `backend/seed.js`, `backend/routes/users.js`. |
| Create, update and delete protected with JWT or session | Yes | `requireLogin` and `requireOwner` in `backend/auth.js`, used in `backend/routes/cars.js`, `renters.js`, `requests.js`, `users.js` |
| Users can only edit or delete their own records (403 otherwise) | Partly | 403 is by role: `requireOwner` in `backend/auth.js` stops staff from changing cars and accounts. Bookings belong to the business, so any staff member may handle any booking; each change is recorded with the user's id in `booking_history`. |
| Database URL and secrets in .env; .env.example committed | [Yes after the fix] | `backend/.env` (read with Node's `--env-file`), `backend/.env.example`. [Before submitting: take `backend/.env` out of the repository and put placeholder values in `.env.example`.] |

### 8.2 What we built

We replaced the in-memory data with a MySQL database. `backend/db.js` creates the `car_rental` database and its six tables when they are missing, so a new computer only needs `npm run seed`. Bookings are saved inside a transaction that locks the car's row, so two people booking the same car at the same moment cannot both succeed. Every booking also gets history rows that say who requested, approved, picked up or returned it.

We added logins for the owner and staff. Passwords are saved only as bcrypt hashes. A successful login creates a session that is stored in MySQL, so a restart does not log anyone out, and five wrong passwords from one IP address lock it out for 15 minutes. Staff routes answer 401 without a login, and owner-only routes (cars and staff accounts) answer 403 to staff.

### 8.3 Database choice

We chose MySQL because our data is relational: a booking belongs to a car, and its history rows point at the booking and at a user, which foreign keys enforce. We also needed transactions with row locks (`SELECT ... FOR UPDATE`) to stop double bookings, and we can open the data in MySQL Workbench to check it. We first tried SQLite, then moved to MySQL; for the online version on Vercel we use TiDB Cloud, which speaks the MySQL protocol, so the same code works.

We had to learn the `mysql2/promise` connection pool, `?` placeholders (against SQL injection), `CREATE TABLE IF NOT EXISTS` with foreign keys, and transactions. We learned these from the MySQL 8.0 Reference Manual, the `mysql2` README, and with AI help (see `AI_LOG.md` entry 9c).

### 8.4 Data model

| Entity | Field | Type | Rules (required, unique, default, reference) |
| --- | --- | --- | --- |
| users | id | INT | primary key, auto increment |
| users | username | VARCHAR(30) | required, unique (we log in with a username instead of an email) |
| users | passwordHash | VARCHAR(100) | required (bcrypt hash) |
| users | role | ENUM('owner', 'staff') | required |
| cars | plate | VARCHAR(10) | required, unique |
| cars | name, type | VARCHAR(60), VARCHAR(20) | required |
| cars | dailyRate | INT | required, must be above 0 (whole pesos) |
| cars | image | MEDIUMTEXT | required (photo path or data URL) |
| cars | status | ENUM('available', 'booked', 'rented', 'maintenance') | default 'available' |
| renters (bookings) | carId | INT | required, reference to cars |
| renters | name, contact | VARCHAR(80), CHAR(11) | required |
| renters | startDate, endDate | CHAR(10) | required, 'YYYY-MM-DD' |
| renters | days, dailyRate, fee | INT | required, copied at booking time |
| renters | deposit, lateFee | INT | default 0 |
| renters | status | ENUM('pending', 'approved', 'active', 'returned', 'cancelled', 'rejected') | required |
| booking_history | renterId | INT | required, reference to renters (deleted with the booking) |
| booking_history | userId | INT | reference to users; empty when the client sent the request |
| booking_history | action, at | VARCHAR(20), DATETIME | required; `at` defaults to now |
| sessions | sid, data, expiresAt | VARCHAR(128), TEXT, BIGINT | `sid` primary key |
| login_attempts | ip, count, since | VARCHAR(45), INT, BIGINT | `ip` primary key |

**Relationship:** one car has many bookings, and each booking belongs to one car. One booking has many history rows. One user has many history rows, and each history row belongs to one user (or to the client when `userId` is empty), which links every booking to the staff who handled it.

### 8.5 Authentication and authorization flow

1. The user types a username and password on `login.html`; `js/login.js` sends `POST /api/login` with `fetch`.
2. `loginLimiter` checks the `login_attempts` table: after 5 wrong passwords from the same IP in 15 minutes it answers 429.
3. The route finds the user by username and checks the password with `bcrypt.compare` against the saved hash. If either is wrong, it records the failure and answers 401 with the same message for both, so nobody can learn which usernames exist.
4. If it is right, the failures are cleared, `req.session.regenerate` gives the user a new session id, and `{ id, username, role }` is saved in the session. `express-session` stores it in the `sessions` table and sends an `httpOnly`, `sameSite: 'strict'` cookie that lasts 8 hours.
5. The browser goes to `/`. The server sends `index.html` only when `req.session.user` exists; otherwise it redirects to the login page.
6. Every later request (for example `PUT /api/cars/4`) carries the cookie. `express-session` loads the session from MySQL, then `requireOwner` answers 401 if nobody is logged in, 403 if the user is staff, and otherwise lets the route run.
7. Logout (`POST /api/logout`) deletes the session row and clears the cookie.

How the server stops one user from changing what they are not allowed to: the user's id and role are read from the server-side session, never from the request body, so they cannot be faked from the browser. A staff account that calls an owner-only route (changing cars or adding accounts) gets 403. Bookings are shared by the whole business, so any staff member may handle any booking, but every change saves `req.session.user.id` in `booking_history`, so we always know who did it.

### 8.6 Key code

```javascript
// backend/auth.js
export const requireOwner = function (req, res, next) {
  if (!req.session.user) return res.status(401).json({ error: 'Please log in.' });
  if (req.session.user.role !== 'owner') return res.status(403).json({ error: 'Only the owner can do this.' });
  next();
};

// backend/routes/auth.js
router.post('/login', loginLimiter, async (req, res, next) => {
  const { username, password } = req.body ?? {};
  if (typeof username !== 'string' || typeof password !== 'string' || !username || !password) {
    return res.status(400).json({ error: 'Enter your username and password.' });
  }
  const user = await first('SELECT * FROM users WHERE username = ?', [username.trim()]);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    await recordFail(req.ip);
    return res.status(401).json({ error: 'Wrong username or password.' });
  }
  await clearFails(req.ip);
  req.session.regenerate(err => {
    if (err) return next(err);
    req.session.user = { id: user.id, username: user.username, role: user.role };
    res.json(req.session.user);
  });
});
```

**Explanation:**

- `requireOwner` is middleware: it runs before an owner-only route. No user in the session means 401 (not logged in); a user whose role is not `owner` gets 403 (logged in but not allowed). Only then does `next()` let the route run.
- The login route first runs `loginLimiter`, which blocks an IP after 5 wrong passwords.
- It checks that both fields are non-empty strings, or answers 400.
- It looks up the user with a `?` placeholder, so the username cannot change the SQL.
- `bcrypt.compare` hashes the typed password with the salt saved in the hash and compares the result; the real password is never stored.
- A wrong username and a wrong password give the same 401 message, and the failure is counted.
- On success, `regenerate` throws away the old session id (so an id planted before login is useless) and saves only the id, username and role in the new session, which is sent back as JSON.

### 8.7 Screenshots

[Insert screenshot: the login page with "Wrong username or password.", and the `users`, `renters` and `booking_history` tables open in MySQL Workbench]

**Figure 6.** Login with a wrong password, and the data saved in MySQL.

### 8.8 Challenges and solutions

| Challenge we met | How we solved it |
| --- | --- |
| Two requests for the same car at the same moment could both pass the overlap check and both be saved. | The check and the insert run in one transaction that first locks the car's row with `SELECT ... FOR UPDATE`, so the second request waits and then sees the first booking. |
| The bookings list query worked on local MySQL but failed on TiDB Cloud. | Rewrote the "last action" join as a grouped subquery (commit 5aab7f7). |
| Each member's PC needed MySQL running with the right password. | Added `backend/setup-mysql.sql` to create the app's own MySQL account, and clear error messages when the connection fails. |

## 9. Setup and Installation

You need Node.js 22.9 or newer and MySQL 8 (running). The `.env` file is read by Node's built-in `--env-file`, so no `dotenv` package is needed.

```bash
git clone https://github.com/jamesabelgas70-creator/Car-Rental-Tracker.git
cd Car-Rental-Tracker/backend
npm install
cp .env.example .env    # then fill in the values
# Local MySQL only: open backend/setup-mysql.sql in MySQL Workbench (as root),
# put the same DB_PASSWORD in it, and run it once
npm run seed            # creates the car_rental database, its tables, 11 cars and the owner account
npm run dev             # http://localhost:3000  (or: npm start)
npm test                # unit tests for the shared rules
```

- Staff dashboard: http://localhost:3000 (redirects to the login page)
- Public booking page: http://localhost:3000/book.html

### 9.1 Environment variables

We use sessions instead of JWT, so the secret is `SESSION_SECRET`, and the database is set with separate `DB_` variables instead of one `DATABASE_URL`.

| Variable | Purpose | Example value (not the real one) |
| --- | --- | --- |
| PORT | Port the server listens on | 3000 |
| SESSION_SECRET | Signs the session cookie so a login cannot be forged | change-me-to-a-long-random-string |
| OWNER_USERNAME | Owner account created by `npm run seed` | owner |
| OWNER_PASSWORD | Owner's password (at least 8 characters) | change-me-123 |
| DB_HOST | MySQL server address | localhost |
| DB_PORT | MySQL port | 3306 |
| DB_USER | MySQL account the app uses | car_rental_app |
| DB_PASSWORD | Password of that MySQL account | your-db-password |
| DB_NAME | Database name | car_rental |
| DB_SSL | Optional: `true` to force TLS (on by default for a remote host) | true |

### 9.2 Sample accounts from the seed

| Email / username | Password | Notes |
| --- | --- | --- |
| The value of `OWNER_USERNAME` in `.env` | The value of `OWNER_PASSWORD` in `.env` | Owner: can do everything, including cars and staff accounts. Created by `npm run seed`. |
| [staff username for the demo] | [staff password for the demo] | Staff: handles bookings only. Created by the owner in the Staff accounts dialog; the seed makes no staff account. |

## 10. AI Usage Summary

**AI tools used:** Claude Code (Claude, by Anthropic)

The full log, with the prompts, is in `AI_LOG.md`.

| # | Activity | What we asked | What the AI gave | Kept / Changed / Rejected | Why |
| --- | --- | --- | --- | --- | --- |
| 1 | 1 | Show the car photos from our image folder on each card instead of "No photo yet". | Renamed the folder to `cars-image/` with lowercase names, pointed the catalog at the files, used `object-fit: contain`. | Kept | The photos now show. Three photos carry other sites' watermarks and still have to be replaced. |
| 2 | 4 | Check the project against the requirements and fix what is missing. | An audit table of 15 problems: whole folder served, XSS, no login, no booking statuses, wrong day count, earnings from unconfirmed bookings. | Kept | We read each finding and fixed them in commit 9192e1b (table 6.3). |
| 3 | 2 | Move the rental rules into pure functions. | `js/shared/rules.js`: dates, 24-hour day counting, overlap, fee, late fee, validation, peso and date formatting, summary. | Kept | The server can now repeat the browser's checks. The new day rule changed our totals, so we checked it with the unit tests. |
| 4 | 2 | Unit tests for the rules. | `tests/rules.test.js` with Node's built-in `node:test`. | Kept | `npm test` shows at once if a change breaks a rule. |
| 5 | 3 | Make the model load and save through the server. | `model.js` with `fetch` through `helpers/api.js`, loading and error messages, `MessageView`, escaping in every view, status buttons. | Kept | Views still never import the model; we traced a click from view to controller to model to server. |
| 6 | 5 | Build the REST API. | Public, staff and owner routes with status codes 200 to 429, reusing `rules.js`. | Changed | We kept the routes in Kinlee's existing `backend/` folder instead of a new `server/` folder, and later moved from Express 4 to 5. |
| 7 | 6 | Add a database and login. | SQLite database, `seed.js`, bcrypt passwords, `express-session`, `requireLogin` / `requireOwner`, a login limit. | Changed | Our instructor wanted the users and data in a real database we can open, so we replaced SQLite with MySQL (entry 8). |
| 8 | 6 | Switch the app to MySQL so we can view it in MySQL Workbench. | `db.js` with six tables and foreign keys, async routes, a locked transaction for bookings, a MySQL session store. | Changed | The bookings list query failed on TiDB Cloud, so Kinlee rewrote it (commit 5aab7f7). |
| 9 | 5, 6 | A public page for clients to request cars. | `book.html`, `bookModel.js`, `bookController.js` reusing the dashboard views; `login.html`. | Changed | GitHub Pages cannot run a server, so the live link broke; we added a Vercel setup (`vercel.json`, `api/index.js`). |
| 10 | 2 | Realistic PH mobile number validation. | `normalizeContact` and a check in `validateRenter`. | Kept | It accepts `0917...`, `+63 917...` and `9171234567`; it later moved into `rules.js`. |
| 11 | 3 | A simpler Add Car form and auto-listed catalog cars. | `catalog.js`, a type and model field instead of a dropdown, scrolling panels. | Kept | Fewer steps for the owner; the catalog cars are added by the seed. |
| 12 | Docs | Fill this documentation template from our code. | A first draft of every section, from the code and the git history. | Changed | Each member checks and rewrites their parts in their own words, and fills the screenshots and the bracketed items. |

### 10.1 What the AI got wrong

When the AI moved the database to MySQL, it wrote the bookings list query with a subquery inside the join (`LEFT JOIN booking_history h ON h.id = (SELECT MAX(id) ... WHERE renterId = r.id)`). It worked on MySQL on our own computers, but failed on TiDB Cloud, the database of our Vercel deployment. [Kinlee: say how you found it, e.g. the bookings list did not load online.] Kinlee rewrote it as a grouped subquery joined on `renterId` (commit 5aab7f7), which works on both.

The AI also first used SQLite for the database. That worked, but did not fit what our instructor asked for (data we can open in MySQL Workbench), so we asked it to switch to MySQL. And its public booking page needed the Node server, which broke our GitHub Pages link (its own notes in AI_LOG.md entry 9 say so); we moved the live version to Vercel.

## 11. Team Contributions

Commit counts are from `git shortlog -sne` on Dec 22, 2026. They show who committed, not everything each member did.

| Member | Activities and files worked on | Contribution summary |
| --- | --- | --- |
| Abelgas, Angel James M. | Activities 1, 3, 4: `index.html`, `js/views/View.js`, `CarListView.js`, `CarFormView.js`, car add / edit / delete in `js/model.js` and `js/controller.js`, `css/style.css`, `js/data/catalog.js` | Team lead and repo owner. Set up the project folders and MVC skeleton, built the car cards and car CRUD, the layout and styling. 21 commits. |
| Kinlee, Dionio | Activities 3, 5, 6: `RentalFormView.js` (now `RenterFormView.js`), renter flow in `js/controller.js`, `backend/server.js`, `backend/routes/cars.js`, `backend/routes/renters.js`, `vercel.json`, `api/index.js`, `backend/db.js` | Built the booking form and the first Express REST API; set up the Vercel and TiDB Cloud deployment and fixed the TiDB query. 9 commits. |
| Lolo, Leandro Alexis | Activity 3: `js/views/SummaryView.js`, `getSummary` (fleet utilization) in `js/model.js`, `RentalsListView.js`, `README.md`, `documentation-draft.md` | Built the summary cards and fleet utilization, the first bookings list, the README and the documentation draft. Ran the AI session in `AI_LOG.md` entries 1 to 9c. 7 commits. |
| Wating, Imina Karel | Activity 1: car photo cards (`backend/data/seed.js`, `cars-image/`); this documentation | Made the seeded cars use the real car photos; filled this documentation. 2 commits. |
| Mamparo, Chona Mari M. | Activities 2, 4, 5, 6: `js/shared/rules.js`, `tests/rules.test.js`, `backend/db.js`, `backend/seed.js`, `backend/auth.js`, `backend/routes/`, `book.html`, `login.html`, `MessageView.js`, `UsersView.js` | Committed the MySQL database, login and staff accounts, public booking page, shared rules and tests (AI-assisted, see `AI_LOG.md`). 1 commit. |

## 12. References

1. OpenJS Foundation. (n.d.). *Express — Node.js web application framework*. https://expressjs.com/
2. OpenJS Foundation. (n.d.). *Node.js documentation*. https://nodejs.org/docs/latest/api/
3. Mozilla. (n.d.). *JavaScript modules*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide/Modules
4. Mozilla. (n.d.). *Intl*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Intl
5. Mozilla. (n.d.). *&lt;dialog&gt;: The Dialog element*. MDN Web Docs. https://developer.mozilla.org/en-US/docs/Web/HTML/Element/dialog
6. Oracle. (n.d.). *MySQL 8.0 reference manual*. https://dev.mysql.com/doc/refman/8.0/en/
7. Sidorares, A. (n.d.). *node-mysql2* [Computer software]. GitHub. https://github.com/sidorares/node-mysql2
8. Express.js. (n.d.). *express-session* [Computer software]. GitHub. https://github.com/expressjs/session
9. dcodeIO. (n.d.). *bcrypt.js* [Computer software]. GitHub. https://github.com/dcodeIO/bcrypt.js
10. PingCAP. (n.d.). *TiDB Cloud documentation*. https://docs.pingcap.com/tidbcloud/
11. Vercel. (n.d.). *Vercel documentation*. https://vercel.com/docs
12. Anthropic. (2026). *Claude Code* [Large language model tool]. https://www.anthropic.com/claude-code
13. [ITPFE 1 course materials, Weeks 1–8, Davao Oriental State University]

## 13. Certification

We certify that this project is our team's own work, that every member can explain the code we submitted, and that all AI assistance is recorded in our AI log.

| Member name | Signature | Date |
| --- | --- | --- |
| Abelgas, Angel James M. | | |
| Kinlee, Dionio | | |
| Lolo, Leandro Alexis | | |
| Wating, Imina Karel | | |
| Mamparo, Chona Mari M. | | |

Keep the template's Instructor Evaluation pages (Instructor Evaluation and Overall feedback) blank at the end of the submitted PDF.
