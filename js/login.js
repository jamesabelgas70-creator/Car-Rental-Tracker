// login.html: one form, one request. Too small to split into model, view and controller.
import { api } from './helpers/api.js';

const form = document.querySelector('.login-form');
const error = form.querySelector('.form-error');
const button = form.querySelector('button[type="submit"]');

form.addEventListener('submit', async e => {
  e.preventDefault();
  const { username, password } = Object.fromEntries(new FormData(form));
  if (!username.trim() || !password) {
    error.textContent = 'Enter your username and password.';
    return;
  }

  button.disabled = true; // no double submit while waiting
  error.textContent = '';
  try {
    await api('/login', { method: 'POST', body: { username, password } });
    window.location.assign('index.html');
  } catch (err) {
    error.textContent = err.message; // wrong password, too many tries, or server not reachable
    form.elements.password.value = '';
    form.elements.password.focus();
  } finally {
    button.disabled = false;
  }
});
