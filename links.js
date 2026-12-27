const root = document.documentElement;
const linksPage = document.getElementById('links-page');
const profileName = document.getElementById('profile-name');
const comeInButton = document.getElementById('come-in');
const skipLink = document.getElementById('skip-invitation');

// Keep in sync with the .invitation-screen fade in invitation.css
const LEAVE_MS = 900;
// How long the opened card stays up before the links appear
const LINGER_MS = 1400;

let lingerTimer;
let leaveTimer;

const showLinks = () => {
  clearTimeout(lingerTimer);
  clearTimeout(leaveTimer);
  root.dataset.stage = 'links';
  linksPage.inert = false;
  window.scrollTo({ top: 0, behavior: 'auto' });
  profileName.focus({ preventScroll: true });
};

if (root.dataset.stage === 'invite') {
  linksPage.inert = true;

  const invite = window.createInvitation({
    onOpened: ({ animated }) => {
      if (!animated) {
        showLinks();
        return;
      }
      comeInButton.focus({ preventScroll: true });
      lingerTimer = setTimeout(leave, LINGER_MS);
    },
  });

  function leave() {
    if (root.dataset.stage === 'links' || invite.screen.classList.contains('is-leaving')) return;
    clearTimeout(lingerTimer);
    if (invite.reduceMotion.matches) {
      showLinks();
      return;
    }
    invite.screen.classList.add('is-leaving');
    leaveTimer = setTimeout(showLinks, LEAVE_MS);
  }

  comeInButton.addEventListener('click', leave);

  skipLink.addEventListener('click', (e) => {
    e.preventDefault();
    showLinks();
  });
}

if (new URLSearchParams(window.location.search).has('subscribed')) {
  document.getElementById('signup-thanks').hidden = false;
}
