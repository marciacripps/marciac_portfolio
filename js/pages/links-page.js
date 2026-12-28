import { Invitation } from '../components/invitation.js';
import { focusWithoutScroll } from '../shared/dom.js';

/**
 * Links page: the invitation lies over the links until it's opened.
 *
 * `<html data-stage>` is "invite" or "links". The inline script in
 * links/index.html skips the invitation for ?opened and ?subscribed.
 */
export class LinksPage {
  // How long the opened card stays up before the links appear
  static LINGER_MS = 1400;

  #lingerTimer;

  constructor(doc = document) {
    this.doc = doc;
    this.page = doc.getElementById('links-page');
    this.profileName = doc.getElementById('profile-name');
    this.comeInButton = doc.getElementById('come-in');
    this.skipLink = doc.getElementById('skip-invitation');
    this.signupThanks = doc.getElementById('signup-thanks');
  }

  get stage() {
    return this.doc.documentElement.dataset.stage;
  }

  set stage(value) {
    this.doc.documentElement.dataset.stage = value;
  }

  start() {
    if (new URLSearchParams(window.location.search).has('subscribed')) {
      this.signupThanks.hidden = false;
    }
    if (this.stage !== 'invite') return;

    this.page.inert = true;
    this.invitation = new Invitation(this.doc.getElementById('invitation'), {
      onOpened: ({ animated }) => this.#onOpened(animated),
    });

    this.comeInButton.addEventListener('click', () => this.leaveInvitation());
    this.skipLink.addEventListener('click', (e) => {
      e.preventDefault();
      this.showLinks();
    });
  }

  leaveInvitation() {
    if (this.stage === 'links') return;
    clearTimeout(this.#lingerTimer);
    this.invitation.leave(() => this.showLinks());
  }

  showLinks() {
    clearTimeout(this.#lingerTimer);
    this.invitation?.stopLeaving();
    this.stage = 'links';
    this.page.inert = false;
    window.scrollTo({ top: 0, behavior: 'auto' });
    focusWithoutScroll(this.profileName);
  }

  #onOpened(animated) {
    if (!animated) {
      this.showLinks();
      return;
    }
    focusWithoutScroll(this.comeInButton);
    this.#lingerTimer = setTimeout(() => this.leaveInvitation(), LinksPage.LINGER_MS);
  }
}
