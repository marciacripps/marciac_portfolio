import { prefersReducedMotion } from '../shared/dom.js';

/** Fades sections up the first time they scroll into view. */
export class SectionReveal {
  #observer;

  constructor(sections, { threshold = 0.08, rootMargin = '0px 0px -6% 0px' } = {}) {
    this.sections = [...sections];
    this.#observer = new IntersectionObserver((entries) => this.#onIntersect(entries), { threshold, rootMargin });
  }

  start() {
    this.sections.forEach((section) => {
      if (prefersReducedMotion()) {
        section.classList.add('fade-in');
        return;
      }
      section.classList.add('fade-ready');
      this.#observer.observe(section);
    });
  }

  #onIntersect(entries) {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('fade-in');
      this.#observer.unobserve(entry.target);
    });
  }
}
