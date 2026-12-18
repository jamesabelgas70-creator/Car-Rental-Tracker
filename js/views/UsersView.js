// UsersView: the owner's "Staff accounts" dialog: every account in the users table, and a form to add staff.
import View from './View.js';
import { escapeHtml, capitalize } from '../helpers/format.js';

class UsersView extends View {
  _parentElement = document.querySelector('.users-dialog');
  _openButton = document.querySelector('.btn-users');

  constructor() {
    super();
    this._parentElement.addEventListener('click', e => {
      if (e.target.closest('.btn-cancel')) this._parentElement.close();
    });
  }

  // Only the owner sees the header button
  showOpenButton(show) {
    this._openButton.hidden = !show;
  }

  addHandlerOpen(handler) {
    this._openButton.addEventListener('click', handler);
  }

  // users = [{ id, username, role }] from the model
  open(users) {
    this.render(users);
    this._parentElement.showModal();
  }

  // The handler gets { username, password }
  addHandlerAdd(handler) {
    this._parentElement.addEventListener('submit', e => {
      e.preventDefault();
      const { username, password } = Object.fromEntries(new FormData(e.target));
      handler({ username: username.trim(), password });
    });
  }

  // Show each error under its field; errors.form above the buttons
  renderErrors(errors = {}) {
    const form = this._parentElement.querySelector('form');
    ['username', 'password'].forEach(name => {
      const field = form.elements[name];
      field.setAttribute('aria-invalid', errors[name] ? 'true' : 'false');
      field.nextElementSibling.textContent = errors[name] || '';
    });
    form.querySelector('.form-error').textContent = errors.form || '';
  }

  renderSaving(saving) {
    this._parentElement.querySelector('button[type="submit"]').disabled = saving;
  }

  _generateMarkup() {
    const rows = this._data
      .map(user => `<li><strong>${escapeHtml(user.username)}</strong> <span class="badge badge-approved">${capitalize(user.role)}</span></li>`)
      .join('');

    return `
      <form class="users-form" novalidate>
        <h2 id="users-title">Staff accounts</h2>
        <ul class="users-list">${rows}</ul>

        <h3 class="details-subtitle">Add a staff account</h3>
        <p class="notice">Staff can handle bookings. Only the owner can change cars and accounts.</p>
        <div class="field-row">
          <div class="field">
            <label for="user-name">Username</label>
            <input id="user-name" name="username" type="text" autocomplete="off" maxlength="30" />
            <small class="field-error" aria-live="polite"></small>
          </div>
          <div class="field">
            <label for="user-password">Password</label>
            <input id="user-password" name="password" type="password" autocomplete="new-password" maxlength="72" />
            <small class="field-error" aria-live="polite"></small>
          </div>
        </div>

        <p class="form-error" role="alert"></p>
        <div class="form-actions">
          <button type="button" class="btn btn-edit btn-cancel">Close</button>
          <button type="submit" class="btn btn-primary">Add staff</button>
        </div>
      </form>`;
  }
}

export default new UsersView();
