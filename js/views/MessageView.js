// MessageView: the banner at the top of a page for "Loading...", errors and success messages,
// plus moving to another page (e.g. the login page when the session ended).
class MessageView {
  _element = document.querySelector('.app-message');

  // type: 'info', 'error' or 'success'. textContent (not innerHTML), so server text can never run as code.
  _show(text, type) {
    this._element.textContent = text;
    this._element.className = `app-message app-message-${type}`;
    this._element.setAttribute('role', type === 'error' ? 'alert' : 'status'); // screen readers announce it
    this._element.hidden = false;
  }

  renderLoading(text = 'Loading...') {
    this._show(text, 'info');
  }

  renderError(text) {
    this._show(text, 'error');
  }

  renderSuccess(text) {
    this._show(text, 'success');
  }

  clear() {
    this._element.hidden = true;
  }

  goTo(url) {
    window.location.assign(url);
  }
}

export default new MessageView();
