import { prefersReducedMotion } from '../shared/dom.js';

const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

/**
 * The gatefold invitation shared by the portfolio and links pages.
 *
 * Each page writes its own cream card (`.invite-card`) inside `.invitation`;
 * this class adds the doors, wax seal and "tap to open" hint around it, and
 * runs the open, leave and reset sequences.
 */
export class Invitation {
  // Keep in sync with the .door and .invitation-screen transitions in css/invitation.css
  static DOOR_MS = 2400;
  static LEAVE_MS = 900;

  #openTimer;
  #leaveTimer;
  #onOpened;

  constructor(screen, { sealText = 'MC', onOpened = () => {} } = {}) {
    this.screen = screen;
    this.card = screen.querySelector('.invitation');
    this.content = screen.querySelector('.invite-card');
    this.#onOpened = onOpened;

    this.#render(sealText);
    this.sealButton = this.card.querySelector('.seal-button');

    this.sealButton.addEventListener('click', () => this.open());
    screen.addEventListener('pointermove', (e) => this.#tilt(e));
    screen.addEventListener('pointerleave', () => this.#resetTilt());
    this.card.classList.add('is-ready');
  }

  get isClosed() {
    return !this.card.classList.contains('is-opening') && !this.card.classList.contains('is-open');
  }

  get isLeaving() {
    return this.screen.classList.contains('is-leaving');
  }

  open() {
    if (!this.isClosed) return;
    this.#resetTilt();
    this.sealButton.setAttribute('aria-expanded', 'true');
    this.content.inert = false;

    if (prefersReducedMotion()) {
      this.#finishOpening();
      return;
    }
    this.card.classList.add('is-opening');
    clearTimeout(this.#openTimer);
    this.#openTimer = setTimeout(() => this.#finishOpening(), Invitation.DOOR_MS);
  }

  /** Fade the whole invitation screen away, then call `onLeft`. */
  leave(onLeft) {
    if (this.isLeaving) return;
    if (prefersReducedMotion()) {
      onLeft();
      return;
    }
    this.screen.classList.add('is-leaving');
    clearTimeout(this.#leaveTimer);
    this.#leaveTimer = setTimeout(onLeft, Invitation.LEAVE_MS);
  }

  stopLeaving() {
    clearTimeout(this.#leaveTimer);
    this.screen.classList.remove('is-leaving');
  }

  /** Snap back to closed without animating the doors. */
  reset() {
    clearTimeout(this.#openTimer);
    this.stopLeaving();
    this.card.classList.add('is-resetting');
    this.card.classList.remove('is-opening', 'is-open');
    this.content.inert = true;
    this.sealButton.hidden = false;
    this.sealButton.setAttribute('aria-expanded', 'false');
    this.#resetTilt();
    void this.card.offsetWidth;
    this.card.classList.remove('is-resetting');
  }

  #finishOpening() {
    this.card.classList.remove('is-opening');
    this.card.classList.add('is-open');
    this.sealButton.hidden = true;
    this.#onOpened({ animated: !prefersReducedMotion() });
  }

  #tilt(e) {
    if (prefersReducedMotion() || !finePointer.matches) return;
    const rect = this.screen.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    this.screen.style.setProperty('--drift-x', `${(x * -22).toFixed(1)}px`);
    this.screen.style.setProperty('--drift-y', `${(y * -12).toFixed(1)}px`);
    if (!this.isClosed) return;
    this.card.classList.add('is-tilting');
    this.card.style.setProperty('--tilt-x', `${(-y * 7).toFixed(2)}deg`);
    this.card.style.setProperty('--tilt-y', `${(x * 9).toFixed(2)}deg`);
  }

  #resetTilt() {
    this.card.classList.remove('is-tilting');
    this.card.style.setProperty('--tilt-x', '0deg');
    this.card.style.setProperty('--tilt-y', '0deg');
    this.screen.style.setProperty('--drift-x', '0px');
    this.screen.style.setProperty('--drift-y', '0px');
  }

  #render(sealText) {
    const door = (side) => `
      <div class="door door-${side}">
        <div class="door-face door-front">
          <span class="door-art"></span>
          <span class="vellum"></span>
          <span class="seal-half"><span class="seal-face">${sealText}</span></span>
        </div>
        <div class="door-face door-back"></div>
      </div>`;

    this.card.insertAdjacentHTML('beforeend', `
      <button type="button" class="seal-button" aria-controls="${this.content.id}" aria-expanded="false" aria-label="Open the invitation"></button>
      <div class="doors" aria-hidden="true">${door('left')}${door('right')}</div>
      <p class="invitation-hint" aria-hidden="true"><span><span class="hint-touch">Tap</span><span class="hint-mouse">Click</span> the seal to open</span></p>`);
  }
}
