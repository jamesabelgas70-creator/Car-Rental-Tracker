// CONTROLLER for the staff dashboard (index.html): the only file that imports both the model and the views.
// It wires each view event to a model call, then renders. It builds no HTML.
import * as model from './model.js';
import carDetailsView from './views/CarDetailsView.js';
import carFormView from './views/CarFormView.js';
import carListView from './views/CarListView.js';
import dateFilterView from './views/DateFilterView.js';
import messageView from './views/MessageView.js';
import renterFormView from './views/RenterFormView.js';
import rentersListView from './views/RentersListView.js';
import summaryView from './views/SummaryView.js';
import usersView from './views/UsersView.js';

// ===== Shared =====

// A failed server call. 401 = the login ended, so go to the login page.
// Field errors go next to the fields; anything else is shown in the form (or the banner when no form is open).
const handleError = function (err, formView = null) {
  if (err.status === 401) return messageView.goTo('login.html');
  if (formView) return formView.renderErrors(err.errors ?? { form: err.message });
  messageView.renderError(err.message);
};

// Filter dates changed: fix the range, update limits, errors, chips and the summary line, then refresh the cards
const controlFilter = function () {
  const { startDate, endDate } = model.clearEarlyReturn(dateFilterView.getDates());
  const summary = model.getAvailabilitySummary(startDate, endDate);
  dateFilterView.setDates({ startDate, endDate });
  dateFilterView.setLimits(model.getDateLimits(startDate));
  dateFilterView.renderErrors(model.validateDates(startDate, endDate));
  dateFilterView.renderRange(summary);
  carListView.render({
    cars: model.getCarsWithStatus(startDate, endDate),
    noneAvailable: summary?.noneAvailable ?? false,
  });
};

// Quick chip "N days": the model works out the new range from the current pick-up date
const controlQuickRange = function (days) {
  dateFilterView.setDates(model.getQuickRange(dateFilterView.getDates().startDate, days));
  controlFilter();
};

// Everything that depends on cars or renters
const renderAll = function () {
  controlFilter();
  rentersListView.render(model.getRenterList());
  summaryView.render(model.getSummary());
  summaryView.renderDate(model.today());
};

// Runs a save in a form: disables the submit button meanwhile, shows server errors in the form.
// Returns true when it worked.
const saveFrom = async function (formView, save) {
  formView.renderSaving(true);
  try {
    await save();
    return true;
  } catch (err) {
    handleError(err, formView);
    return false;
  } finally {
    formView.renderSaving(false);
  }
};

// ===== Cars =====

// "+ Add car": empty form
const controlNewCar = function () {
  if (!model.isOwner()) return messageView.renderError('Only the owner can add cars.');
  carFormView.open({ types: model.CAR_TYPES, car: {} });
};

// "View Details" on a card: that car with its status for the filter dates and its bookings
const controlCarDetails = function (id) {
  const { startDate, endDate } = dateFilterView.getDates();
  const car = model.getCarDetails(id, startDate, endDate);
  if (car) carDetailsView.open(car);
};

// Edit in the details dialog: swap to the car form, prefilled with that car
const controlEditCar = function (id) {
  carDetailsView.close();
  carFormView.open({ types: model.CAR_TYPES, car: model.getCarFormData(id) });
};

// A photo was chosen and resized by the view: check it with the model, then show it or the error
const controlPhoto = function ({ image, error }) {
  carFormView.renderPhoto({ image, error: error || model.validateImage(image) });
};

const controlSaveCar = async function (data) {
  const errors = model.validateCar(data);
  carFormView.renderErrors(errors);
  if (model.hasErrors(errors)) return;
  if (!(await saveFrom(carFormView, () => model.saveCar(data)))) return;
  carFormView.close();
  renderAll();
};

// Delete in the details dialog: refused (with the server's message in the dialog) while the car has bookings
const controlDeleteCar = async function (id) {
  try {
    await model.deleteCar(id);
  } catch (err) {
    if (err.status === 401) return messageView.goTo('login.html');
    return carDetailsView.renderError(err.message);
  }
  carDetailsView.close();
  renderAll();
};

// ===== Renters (bookings) =====

// "Rent Now" on a card: car prefilled, dates copied from the filter
const controlNewRenter = function (carId) {
  const { startDate, endDate } = model.getPrefillRange(dateFilterView.getDates());
  renterFormView.open({ cars: model.getBookableCars(), renter: { carId, startDate, endDate } });
  controlRenterDates(renterFormView.getData());
};

const controlEditRenter = function (id) {
  renterFormView.open({ cars: model.getBookableCars(id), renter: model.getRenter(id) });
  controlRenterDates(renterFormView.getData());
};

// Car or dates changed in the renter form: fix the range, update the limits and the live fee preview
const controlRenterDates = function ({ id, carId, startDate, endDate }) {
  const range = model.clearEarlyReturn({ startDate, endDate });
  renterFormView.setDates(range);
  renterFormView.setLimits(model.getDateLimits(range.startDate));
  renterFormView.renderPreview(model.getQuote(carId, range.startDate, range.endDate, id));
};

const controlSaveRenter = async function (data) {
  const errors = model.validateRenter(data);
  renterFormView.renderErrors(errors);
  if (model.hasErrors(errors)) return;
  if (!(await saveFrom(renterFormView, () => model.saveRenter(data)))) return;
  renterFormView.close();
  renderAll();
};

// Approve, Reject, Picked up, Returned or Cancel on a booking
const controlRenterAction = async function (id, action) {
  try {
    await model.changeRenterStatus(id, action);
    messageView.clear();
  } catch (err) {
    handleError(err);
  }
  renderAll();
};

const controlDeleteRenter = async function (id) {
  try {
    await model.deleteRenter(id);
    messageView.clear();
  } catch (err) {
    handleError(err);
  }
  renderAll();
};

// ===== Staff accounts (owner only) =====

const controlOpenUsers = async function () {
  try {
    await model.loadUsers();
    usersView.open(model.state.users);
  } catch (err) {
    handleError(err);
  }
};

const controlAddUser = async function (data) {
  const errors = model.validateUser(data);
  usersView.renderErrors(errors);
  if (model.hasErrors(errors)) return;
  if (await saveFrom(usersView, () => model.addUser(data))) usersView.render(model.state.users); // new list, empty form
};

const controlLogout = async function () {
  try {
    await model.logout();
  } finally {
    messageView.goTo('login.html');
  }
};

// ===== Start =====

const init = async function () {
  messageView.renderLoading('Loading cars and bookings...');
  try {
    await model.loadState();
  } catch (err) {
    return handleError(err);
  }
  messageView.clear();
  summaryView.renderUser(model.state.user);
  usersView.showOpenButton(model.isOwner());
  dateFilterView.setDates(model.getDefaultRange()); // today -> tomorrow on every load
  renderAll();

  carListView.addHandlerNew(controlNewCar);
  carListView.addHandlerDetails(controlCarDetails);
  carListView.addHandlerAddRenter(controlNewRenter);
  carDetailsView.addHandlerEdit(controlEditCar);
  carDetailsView.addHandlerDelete(controlDeleteCar);
  carFormView.addHandlerPhoto(controlPhoto);
  carFormView.addHandlerSubmit(controlSaveCar);
  dateFilterView.addHandlerChange(controlFilter);
  dateFilterView.addHandlerQuickRange(controlQuickRange);
  renterFormView.addHandlerChange(controlRenterDates);
  renterFormView.addHandlerSubmit(controlSaveRenter);
  rentersListView.addHandlerEdit(controlEditRenter);
  rentersListView.addHandlerDelete(controlDeleteRenter);
  rentersListView.addHandlerAction(controlRenterAction);
  summaryView.addHandlerLogout(controlLogout);
  usersView.addHandlerOpen(controlOpenUsers);
  usersView.addHandlerAdd(controlAddUser);
};

init();
