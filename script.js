const root = document.documentElement;
const comeInButton = document.getElementById('come-in');
const skipLink = document.getElementById('skip-invitation');
const portfolio = document.getElementById('portfolio');
const portfolioTop = document.getElementById('portfolio-top');
const header = document.querySelector('.site-header');

// Keep in sync with the .invitation-screen fade in invitation.css
const LEAVE_MS = 900;
const PORTFOLIO_HASHES = new Set(['portfolio', 'work', 'about', 'contact']);

if ('scrollRestoration' in history) {
  history.scrollRestoration = 'manual';
}

let leaveTimer;

const focusWithoutScroll = (el) => {
  if (!el) return;
  if (!el.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName)) {
    el.setAttribute('tabindex', '-1');
  }
  el.focus({ preventScroll: true });
};

const invite = window.createInvitation({
  onOpened: () => focusWithoutScroll(comeInButton),
});
const invitationScreen = invite.screen;
const reduceMotion = () => invite.reduceMotion.matches;

const hashTarget = (hash) => {
  const id = (hash || '').replace(/^#/, '');
  if (!PORTFOLIO_HASHES.has(id)) return null;
  return id === 'portfolio' ? portfolioTop : document.getElementById(id);
};

const scrollToSection = (target, smooth) => {
  if (!target || target === portfolioTop) {
    window.scrollTo({ top: 0, behavior: 'auto' });
    return;
  }
  const offset = header ? header.offsetHeight : 0;
  const top = target.getBoundingClientRect().top + window.pageYOffset - offset;
  window.scrollTo({ top, behavior: smooth && !reduceMotion() ? 'smooth' : 'auto' });
};

// ---- Moving between the invitation and the portfolio ----
const showPortfolio = (target, { push = true } = {}) => {
  clearTimeout(leaveTimer);
  root.dataset.stage = 'portfolio';
  invitationScreen.classList.remove('is-leaving');

  if (push) {
    const id = target && target !== portfolioTop ? target.id : 'portfolio';
    history.pushState({ stage: 'portfolio' }, '', `#${id}`);
  }

  portfolio.classList.remove('is-arriving');
  if (!reduceMotion()) {
    void portfolio.offsetWidth;
    portfolio.classList.add('is-arriving');
  }

  scrollToSection(target, false);
  focusWithoutScroll(target || portfolioTop);
};

const enterPortfolio = () => {
  if (root.dataset.stage === 'portfolio' || invitationScreen.classList.contains('is-leaving')) return;
  if (reduceMotion()) {
    showPortfolio(portfolioTop);
    return;
  }
  invitationScreen.classList.add('is-leaving');
  leaveTimer = setTimeout(() => showPortfolio(portfolioTop), LEAVE_MS);
};

const showInvitation = ({ push = false } = {}) => {
  clearTimeout(leaveTimer);
  root.dataset.stage = 'invite';
  portfolio.classList.remove('is-arriving');
  invite.reset();

  if (push) {
    history.pushState({ stage: 'invite' }, '', window.location.pathname + window.location.search);
  }

  window.scrollTo({ top: 0, behavior: 'auto' });
  focusWithoutScroll(invite.sealButton);
};

comeInButton.addEventListener('click', enterPortfolio);

skipLink.addEventListener('click', (e) => {
  e.preventDefault();
  showPortfolio(portfolioTop);
});

document.querySelectorAll('[data-back-to-invitation]').forEach((link) => {
  link.addEventListener('click', (e) => {
    e.preventDefault();
    showInvitation({ push: true });
  });
});

// In-portfolio links scroll without adding history entries
portfolio.querySelectorAll('a[href^="#"]:not([data-back-to-invitation])').forEach((link) => {
  link.addEventListener('click', (e) => {
    const target = hashTarget(link.getAttribute('href'));
    if (!target) return;
    e.preventDefault();
    history.replaceState({ stage: 'portfolio' }, '', link.getAttribute('href'));
    scrollToSection(target, true);
    focusWithoutScroll(target);
  });
});

window.addEventListener('popstate', () => {
  const target = hashTarget(window.location.hash);
  if (!target) {
    if (root.dataset.stage !== 'invite') showInvitation();
    return;
  }
  if (root.dataset.stage !== 'portfolio') {
    showPortfolio(target, { push: false });
  } else {
    scrollToSection(target, true);
  }
});

// Deep links (e.g. /#work) skip the invitation; the inline head script already set the stage
if (root.dataset.stage === 'portfolio') {
  const target = hashTarget(window.location.hash);
  window.addEventListener('load', () => scrollToSection(target, false), { once: true });
}

// ---- Section reveals ----
const revealObserver = new IntersectionObserver(
  (entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('fade-in');
        revealObserver.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.08, rootMargin: '0px 0px -6% 0px' }
);

document.querySelectorAll('main section:not(.masthead)').forEach((section) => {
  if (reduceMotion()) {
    section.classList.add('fade-in');
    return;
  }
  section.classList.add('fade-ready');
  revealObserver.observe(section);
});
