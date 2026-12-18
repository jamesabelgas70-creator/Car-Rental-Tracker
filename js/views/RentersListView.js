import View from './View.js';
import { formatDate, formatPeso, escapeHtml, capitalize } from '../helpers/format.js';

const svg = paths =>
  `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;
const CAR_ICON = svg(
  '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>'
);
const CALENDAR_ICON = svg('<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>');
const PENCIL_ICON = svg('<path d="M17 3a2.85 2.85 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/>');
const TRASH_ICON = svg('<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>');

// "Leandro Lolo" -> "LL", "Ana" -> "A" (first and last word only; text formatting, no photo)
const initials = name => {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '?';
  return (words[0][0] + (words.length > 1 ? words.at(-1)[0] : '')).toUpperCase();
};

// Button text for each status action (the model decides which actions a booking allows)
const ACTION_LABELS = { approve: 'Approve', reject: 'Reject', pickup: 'Picked up', return: 'Returned', cancel: 'Cancel' };
// Actions that cannot be undone ask first
const CONFIRM = { reject: 'Reject this request?', cancel: 'Cancel this booking?' };

class RentersListView extends View {
  _parentElement = document.querySelector('.renter-list');

  addHandlerEdit(handler) {
    this._parentElement.addEventListener('click', e => {
      const btn = e.target.closest('.btn-edit');
      if (!btn) return;
      handler(Number(btn.closest('.renter').dataset.id));
    });
  }

  addHandlerDelete(handler) {
    this._parentElement.addEventListener('click', e => {
      const btn = e.target.closest('.btn-delete');
      if (!btn) return;
      if (!confirm('Delete this booking for good?')) return;
      handler(Number(btn.closest('.renter').dataset.id));
    });
  }

  // A status button: the handler gets (id, action), e.g. (12, 'approve')
  addHandlerAction(handler) {
    this._parentElement.addEventListener('click', e => {
      const btn = e.target.closest('[data-action]');
      if (!btn) return;
      const { action } = btn.dataset;
      if (CONFIRM[action] && !confirm(CONFIRM[action])) return;
      handler(Number(btn.closest('.renter').dataset.id), action);
    });
  }

  // data = bookings from model.getRenterList(), latest pick-up first,
  // each with carName, carPlate, label, actions, canEdit, canDelete and total
  _generateMarkup() {
    if (this._data.length === 0) {
      return '<li class="empty">No bookings yet. Click Rent Now on a car, or wait for client requests.</li>';
    }

    return this._data
      .map(renter => {
        const days = `${renter.days} ${renter.days === 1 ? 'day' : 'days'}`;
        const car = `${renter.carName}${renter.carPlate ? ` (${renter.carPlate})` : ''}`;
        const extras = [
          renter.deposit ? `Deposit ${formatPeso(renter.deposit)}` : '',
          renter.lateFee ? `Late fee ${formatPeso(renter.lateFee)}` : '',
        ].filter(Boolean);
        const actions = renter.actions
          .map(action => `<button type="button" class="btn btn-outline btn-sm" data-action="${action}">${ACTION_LABELS[action]}</button>`)
          .join('');

        return `
          <li class="renter" data-id="${renter.id}">
            <span class="avatar" aria-hidden="true">${escapeHtml(initials(renter.name))}</span>
            <div class="renter-body">
              <div class="renter-top">
                <strong class="renter-name">${escapeHtml(renter.name)}</strong>
                <span class="badge badge-${renter.label}">${capitalize(renter.label)}</span>
              </div>
              <span class="renter-meta">${CAR_ICON} ${escapeHtml(car)}</span>
              <span class="renter-meta">${CALENDAR_ICON} ${formatDate(renter.startDate)} – ${formatDate(renter.endDate)} (${days})</span>
              <span class="renter-meta">${escapeHtml(renter.contact)}${
                renter.hasLicensePhoto ? ` · <a href="/api/renters/${renter.id}/license" target="_blank" rel="noopener">View license</a>` : ''
              }</span>
              ${extras.length ? `<span class="renter-meta">${extras.join(' · ')}</span>` : ''}
              ${renter.handledBy ? `<span class="renter-by">${escapeHtml(capitalize(renter.handledBy))}</span>` : ''}
              <div class="renter-bottom">
                <span class="renter-fee">${formatPeso(renter.total)}</span>
                <div class="renter-actions">
                  ${actions}
                  ${renter.canEdit ? `<button type="button" class="btn btn-outline btn-sm btn-edit">${PENCIL_ICON} Edit</button>` : ''}
                  ${renter.canDelete ? `<button type="button" class="btn btn-danger btn-sm btn-delete">${TRASH_ICON} Delete</button>` : ''}
                </div>
              </div>
            </div>
          </li>`;
      })
      .join('');
  }
}

export default new RentersListView();
