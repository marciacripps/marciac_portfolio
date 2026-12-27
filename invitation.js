// Shared by the portfolio and links pages: pointer tilt and breaking the seal.
window.createInvitation = function createInvitation({ onOpened }) {
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
  const screen = document.getElementById('invitation');
  const invitation = document.getElementById('invitation-card');
  const inviteCard = document.getElementById('invite-card');
  const sealButton = document.getElementById('open-seal');

  // Keep in sync with the .door transition in invitation.css
  const DOOR_MS = 2400;
  let openTimer;

  const isClosed = () =>
    !invitation.classList.contains('is-opening') && !invitation.classList.contains('is-open');

  const resetTilt = () => {
    invitation.classList.remove('is-tilting');
    invitation.style.setProperty('--tilt-x', '0deg');
    invitation.style.setProperty('--tilt-y', '0deg');
    screen.style.setProperty('--drift-x', '0px');
    screen.style.setProperty('--drift-y', '0px');
  };

  screen.addEventListener('pointermove', (e) => {
    if (reduceMotion.matches || !finePointer.matches) return;
    const rect = screen.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    screen.style.setProperty('--drift-x', `${(x * -22).toFixed(1)}px`);
    screen.style.setProperty('--drift-y', `${(y * -12).toFixed(1)}px`);
    if (!isClosed()) return;
    invitation.classList.add('is-tilting');
    invitation.style.setProperty('--tilt-x', `${(-y * 7).toFixed(2)}deg`);
    invitation.style.setProperty('--tilt-y', `${(x * 9).toFixed(2)}deg`);
  });

  screen.addEventListener('pointerleave', resetTilt);

  const open = () => {
    if (!isClosed()) return;
    resetTilt();
    sealButton.setAttribute('aria-expanded', 'true');
    inviteCard.inert = false;

    const finish = () => {
      invitation.classList.remove('is-opening');
      invitation.classList.add('is-open');
      sealButton.hidden = true;
      onOpened({ animated: !reduceMotion.matches });
    };

    if (reduceMotion.matches) {
      finish();
      return;
    }

    invitation.classList.add('is-opening');
    clearTimeout(openTimer);
    openTimer = setTimeout(finish, DOOR_MS);
  };

  sealButton.addEventListener('click', open);

  // Snap back to closed without animating the doors
  const reset = () => {
    clearTimeout(openTimer);
    invitation.classList.add('is-resetting');
    invitation.classList.remove('is-opening', 'is-open');
    screen.classList.remove('is-leaving');
    inviteCard.inert = true;
    sealButton.hidden = false;
    sealButton.setAttribute('aria-expanded', 'false');
    resetTilt();
    void invitation.offsetWidth;
    invitation.classList.remove('is-resetting');
  };

  return { reset, reduceMotion, screen, sealButton };
};
