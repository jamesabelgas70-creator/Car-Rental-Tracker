// Owner: KINLEE - RenterFormView (add AND edit a booking, shown in a <dialog>).
// Also used on the public page (book.html) with isPublic: true, where a client sends a request.
import View from './View.js';
import { formatPeso, escapeHtml } from '../helpers/format.js';
import { resizePhoto } from '../helpers/photo.js';

class RenterFormView extends View {
  _parentElement = document.querySelector('.renter-dialog');
  _licensePhoto = ''; // the resized license photo to send; '' keeps the saved one when editing

  constructor() {
    super();
    // Cancel just closes the dialog (Esc also closes it, built into <dialog>)
    this._parentElement.addEventListener('click', e => {
      if (e.target.closest('.btn-cancel')) this.close();
    });

    // License photo chosen: resize it and show it, or show why it was refused
    this._parentElement.addEventListener('change', async e => {
      if (e.target.name !== 'licensePhoto' || !e.target.files[0]) return;
      const input = e.target;
      const preview = this._parentElement.querySelector('.license-preview');
      try {
        this._licensePhoto = await resizePhoto(input.files[0]);
        preview.src = this._licensePhoto;
        preview.hidden = false;
        this._showFieldError(input, '');
      } catch (err) {
        this._licensePhoto = '';
        input.value = '';
        preview.hidden = true;
        this._showFieldError(input, err.message);
      }
    });
  }

  _showFieldError(field, message) {
    field.setAttribute('aria-invalid', message ? 'true' : 'false');
    field.nextElementSibling.textContent = message;
  }

  // data = { cars, renter, isPublic }. renter holds the prefilled values; it has an id only when editing.
  open(data) {
    this._licensePhoto = '';
    this.render(data);
    this._parentElement.showModal();
  }

  close() {
    this._parentElement.close();
  }

  // Form values with ids as numbers (id is null for a new booking, carId is 0 when none is picked).
  // deposit is '' on the public form (there is no deposit field there).
  getData() {
    const data = Object.fromEntries(new FormData(this._parentElement.querySelector('form')));
    return {
      id: Number(data.id) || null,
      name: data.name.trim(),
      contact: data.contact.trim(),
      licensePhoto: this._licensePhoto,
      carId: Number(data.carId),
      startDate: data.startDate,
      endDate: data.endDate,
      deposit: data.deposit ?? '',
    };
  }

  // Live preview: fires while the car or dates change
  addHandlerChange(handler) {
    this._parentElement.addEventListener('input', e => {
      if (['carId', 'startDate', 'endDate'].includes(e.target.name)) handler(this.getData());
    });
  }

  addHandlerSubmit(handler) {
    this._parentElement.addEventListener('submit', e => {
      e.preventDefault();
      handler(this.getData());
    });
  }

  // Only writes a value that changed, so it never interrupts someone typing a date
  setDates({ startDate, endDate }) {
    const inputs = this._parentElement.querySelector('form').elements;
    if (inputs.startDate.value !== startDate) inputs.startDate.value = startDate;
    if (inputs.endDate.value !== endDate) inputs.endDate.value = endDate;
  }

  // min/max values come from the controller (the model decides them)
  setLimits({ startMin, startMax, endMin, endMax }) {
    const { startDate, endDate } = this._parentElement.querySelector('form').elements;
    startDate.min = startMin;
    startDate.max = startMax;
    endDate.min = endMin;
    endDate.max = endMax;
  }

  // quote = { days, dailyRate, fee } from the model, or null (invalid dates: the preview is hidden)
  renderPreview(quote) {
    const box = this._parentElement.querySelector('.renter-total');
    box.hidden = !quote;
    if (!quote) return;
    const { days, dailyRate, fee } = quote;
    box.querySelector('output').value = `${days} ${days === 1 ? 'day' : 'days'} x ${formatPeso(dailyRate)} = ${formatPeso(fee)}`;
  }

  // Show each error in the <small> right under its field. errors.form: a message for the whole form.
  renderErrors(errors = {}) {
    const form = this._parentElement.querySelector('form');
    form.querySelectorAll('.field-error').forEach(small => {
      const field = small.previousElementSibling;
      this._showFieldError(field, errors[field.name] || '');
    });
    form.querySelector('.form-error').textContent = errors.form || '';
  }

  // While saving: the submit button is disabled, so a double click cannot book twice
  renderSaving(saving) {
    this._parentElement.querySelector('button[type="submit"]').disabled = saving;
  }

  _generateMarkup() {
    const { cars, renter, isPublic = false } = this._data;
    const isEdit = Boolean(renter.id);
    const title = isPublic ? 'Request a car' : isEdit ? 'Edit booking' : 'Add booking';
    const submit = isPublic ? 'Send request' : isEdit ? 'Save changes' : 'Add booking';
    const options = cars
      .map(
        car => `
          <option value="${car.id}" ${car.id === renter.carId ? 'selected' : ''}>
            ${escapeHtml(car.name)} - ${formatPeso(car.dailyRate)}/day
          </option>`
      )
      .join('');

    // The deposit is decided by staff, so the public form does not ask for it
    const deposit = isPublic
      ? ''
      : `
        <div class="field">
          <label for="renter-deposit">Deposit (₱, optional)</label>
          <input id="renter-deposit" name="deposit" type="number" min="0" step="1" placeholder="0"
            value="${renter.deposit || ''}" />
          <small class="field-error" aria-live="polite"></small>
        </div>`;

    return `
      <form class="renter-form" novalidate>
        <h2 id="renter-form-title">${title}</h2>
        <input type="hidden" name="id" value="${renter.id ?? ''}" />

        <div class="field">
          <label for="renter-name">Renter name</label>
          <input id="renter-name" name="name" type="text" autocomplete="name" maxlength="80" value="${escapeHtml(renter.name)}" />
          <small class="field-error" aria-live="polite"></small>
        </div>

        <div class="field">
          <label for="renter-contact">Contact number</label>
          <input id="renter-contact" name="contact" type="tel" inputmode="tel" autocomplete="tel" maxlength="20"
            placeholder="0917 123 4567" value="${escapeHtml(renter.contact)}" />
          <small class="field-error" aria-live="polite"></small>
        </div>

        <div class="field">
          <label for="renter-license">Driver's license photo${renter.hasLicensePhoto ? ' (choose one only to replace it)' : ''}</label>
          <input id="renter-license" name="licensePhoto" type="file" accept="image/jpeg,image/png,image/webp" />
          <small class="field-error" aria-live="polite"></small>
          <img class="license-preview" alt="Selected driver's license photo" hidden />
        </div>

        <div class="field">
          <label for="renter-car">Car</label>
          <select id="renter-car" name="carId">
            <option value="">Select a car</option>
            ${options}
          </select>
          <small class="field-error" aria-live="polite"></small>
        </div>

        <div class="field-row">
          <div class="field">
            <label for="renter-start">Pick-up date</label>
            <input id="renter-start" name="startDate" type="date" value="${renter.startDate ?? ''}" />
            <small class="field-error" aria-live="polite"></small>
          </div>
          <div class="field">
            <label for="renter-end">Return date</label>
            <input id="renter-end" name="endDate" type="date" value="${renter.endDate ?? ''}" />
            <small class="field-error" aria-live="polite"></small>
          </div>
        </div>
        ${deposit}

        <p class="renter-total" aria-live="polite" hidden><output></output></p>
        <p class="notice">Days are counted in 24-hour periods (pick-up Nov 9, return Nov 10 = 1 day). Gas is not included.
          Late returns are charged the daily rate for each extra day.</p>
        ${isPublic ? '<p class="notice">Your request stays <strong>pending</strong> until our staff approve it.</p>' : ''}

        <p class="form-error" role="alert"></p>
        <div class="form-actions">
          <button type="button" class="btn btn-edit btn-cancel">Cancel</button>
          <button type="submit" class="btn btn-primary">${submit}</button>
        </div>
      </form>`;
  }
}

export default new RenterFormView();
