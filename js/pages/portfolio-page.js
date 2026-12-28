import { Invitation } from '../components/invitation.js';
import { SectionReveal } from '../components/section-reveal.js';
import { focusWithoutScroll, prefersReducedMotion } from '../shared/dom.js';

/**
 * Home page: the invitation first, then the portfolio behind it.
 *
 * `<html data-stage>` says which one is showing ("invite" or "portfolio").
 * The inline script in index.html sets it before first paint so deep links
 * like /#work skip straight to the portfolio.
 */
export class PortfolioPage {
  constructor(doc = document) {
    this.doc = doc;
    this.shell = doc.getElementById('portfolio');
    this.top = doc.getElementById('portfolio-top');
    this.header = doc.querySelector('.site-header');
    this.comeInButton = doc.getElementById('come-in');
    this.skipLink = doc.getElementById('skip-invitation');
    this.invitation = new Invitation(doc.getElementById('invitation'), {
      onOpened: () => focusWithoutScroll(this.comeInButton),
    });
  }

  get stage() {
    return this.doc.documentElement.dataset.stage;
  }

  set stage(value) {
    this.doc.documentElement.dataset.stage = value;
  }

  start() {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual';

    this.comeInButton.addEventListener('click', () => this.enterPortfolio());
    this.skipLink.addEventListener('click', (e) => {
      e.preventDefault();
      this.showPortfolio(this.top);
    });

    this.doc.querySelectorAll('[data-back-to-invitation]').forEach((link) => {
      link.addEventListener('click', (e) => {
        e.preventDefault();
        this.showInvitation({ push: true });
      });
    });

    // In-portfolio links scroll without adding history entries
    this.shell.querySelectorAll('a[href^="#"]:not([data-back-to-invitation])').forEach((link) => {
      link.addEventListener('click', (e) => {
        const target = this.sectionFor(link.getAttribute('href'));
        if (!target) return;
        e.preventDefault();
        history.replaceState({ stage: 'portfolio' }, '', link.getAttribute('href'));
        this.scrollToSection(target, { smooth: true });
        focusWithoutScroll(target);
      });
    });

    window.addEventListener('popstate', () => this.#onPopState());

    if (this.stage === 'portfolio') {
      const target = this.sectionFor(window.location.hash);
      window.addEventListener('load', () => this.scrollToSection(target), { once: true });
    }

    new SectionReveal(this.shell.querySelectorAll('main section:not(.masthead)')).start();
  }

  /** The portfolio section a hash like "#work" points to, or null. */
  sectionFor(hash) {
    const id = (hash || '').replace(/^#/, '');
    if (!id) return null;
    if (id === 'portfolio') return this.top;
    const section = this.doc.getElementById(id);
    return section && section.matches('main > section') && this.shell.contains(section) ? section : null;
  }

  scrollToSection(target, { smooth = false } = {}) {
    if (!target || target === this.top) {
      window.scrollTo({ top: 0, behavior: 'auto' });
      return;
    }
    const offset = this.header ? this.header.offsetHeight : 0;
    const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
    window.scrollTo({ top, behavior: smooth && !prefersReducedMotion() ? 'smooth' : 'auto' });
  }

  enterPortfolio() {
    if (this.stage === 'portfolio') return;
    this.invitation.leave(() => this.showPortfolio(this.top));
  }

  showPortfolio(target, { push = true } = {}) {
    this.invitation.stopLeaving();
    this.stage = 'portfolio';

    if (push) {
      const id = target && target !== this.top ? target.id : 'portfolio';
      history.pushState({ stage: 'portfolio' }, '', `#${id}`);
    }

    this.shell.classList.remove('is-arriving');
    if (!prefersReducedMotion()) {
      void this.shell.offsetWidth;
      this.shell.classList.add('is-arriving');
    }

    this.scrollToSection(target);
    focusWithoutScroll(target || this.top);
  }

  showInvitation({ push = false } = {}) {
    this.stage = 'invite';
    this.shell.classList.remove('is-arriving');
    this.invitation.reset();

    if (push) {
      history.pushState({ stage: 'invite' }, '', window.location.pathname + window.location.search);
    }

    window.scrollTo({ top: 0, behavior: 'auto' });
    focusWithoutScroll(this.invitation.sealButton);
  }

  #onPopState() {
    const target = this.sectionFor(window.location.hash);
    if (!target) {
      if (this.stage !== 'invite') this.showInvitation();
      return;
    }
    if (this.stage !== 'portfolio') {
      this.showPortfolio(target, { push: false });
    } else {
      this.scrollToSection(target, { smooth: true });
    }
  }
}
