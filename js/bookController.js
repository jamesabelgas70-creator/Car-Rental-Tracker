// CONTROLLER for the public booking page (book.html): browse cars, check dates, send a request.
// Reuses the dashboard's card, date filter and form views; only the model is different (bookModel.js).
import * as model from './bookModel.js';
import carListView from './views/CarListView.js';
import dateFilterView from './views/DateFilterView.js';
import messageView from './views/MessageView.js';
import renterFormView from './views/RenterFormView.js';
import { formatPeso } from './helpers/format.js';

// Dates changed: ask the server which cars are free, then redraw
const controlFilter = async function () {
  const { startDate, endDate } = model.clearEarlyReturn(dateFilterView.getDates());
  dateFilterView.setDates({ startDate, endDate });
  dateFilterView.setLimits(model.getDateLimits(startDate));
  dateFilterView.renderErrors(model.validateDates(startDate, endDate));
  try {
    await model.loadAvailability(startDate, endDate);
  } catch (err) {
    return messageView.renderError(err.message);
  }
  const summary = model.getAvailabilitySummary(startDate, endDate);
  dateFilterView.renderRange(summary);
  carListView.render({ cars: model.getCarsWithStatus(), noneAvailable: summary?.noneAvailable ?? false, isPublic: true });
};

const controlQuickRange = function (days) {
  dateFilterView.setDates(model.getQuickRange(dateFilterView.getDates().startDate, days));
  controlFilter();
};

// "Request this car": the form with the car and the chosen dates filled in
const controlNewRequest = function (carId) {
  const { startDate, endDate } = model.getPrefillRange(dateFilterView.getDates());
  renterFormView.open({ cars: model.getBookableCars(), renter: { carId, startDate, endDate }, isPublic: true });
  controlRequestDates(renterFormView.getData());
};

const controlRequestDates = function ({ carId, startDate, endDate }) {
  const range = model.clearEarlyReturn({ startDate, endDate });
  renterFormView.setDates(range);
  renterFormView.setLimits(model.getDateLimits(range.startDate));
  renterFormView.renderPreview(model.getQuote(carId, range.startDate, range.endDate));
};

const controlSendRequest = async function (data) {
  const errors = model.validateRequest(data);
  renterFormView.renderErrors(errors);
  if (model.hasErrors(errors)) return;

  renterFormView.renderSaving(true);
  try {
    const request = await model.sendRequest(data);
    renterFormView.close();
    messageView.renderSuccess(
      `Request #${request.id} sent: ${request.days} ${request.days === 1 ? 'day' : 'days'}, ${formatPeso(request.fee)}. ` +
        'It is pending until our staff approve it. We will contact you on your number.'
    );
    controlFilter(); // the requested car is now taken for those dates
  } catch (err) {
    renterFormView.renderErrors(err.errors ?? { form: err.message });
  } finally {
    renterFormView.renderSaving(false);
  }
};

const init = function () {
  dateFilterView.setDates(model.getDefaultRange());
  controlFilter();
  carListView.addHandlerAddRenter(controlNewRequest);
  dateFilterView.addHandlerChange(controlFilter);
  dateFilterView.addHandlerQuickRange(controlQuickRange);
  renterFormView.addHandlerChange(controlRequestDates);
  renterFormView.addHandlerSubmit(controlSendRequest);
};

init();
