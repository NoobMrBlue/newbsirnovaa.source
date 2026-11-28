// Shared open/close behaviour for the page's native <dialog>s: an animated
// close, background scroll lock while any dialog is open, Escape and
// backdrop-click to close, and silencing any video inside on close.

const root = document.documentElement;

export const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

export const getDialog = (id: string): HTMLDialogElement | null => {
  const el = document.getElementById(id);
  return el instanceof HTMLDialogElement ? el : null;
};

const unlockScroll = () => {
  if (!document.querySelector('dialog[open]')) root.classList.remove('has-dialog');
};

export const openDialog = (dialog: HTMLDialogElement | null) => {
  if (!dialog || dialog.open) return;
  dialog.showModal();
  root.classList.add('has-dialog');
};

export const closeDialog = (dialog: HTMLDialogElement | null) => {
  if (!dialog || !dialog.open || dialog.classList.contains('is-closing')) return;

  // Silence any clip inside right away, rather than after the closing
  // animation and the dialog's (deferred) close event.
  dialog.querySelectorAll('video').forEach((v) => v.pause());

  if (reducedMotion.matches) {
    dialog.close();
    unlockScroll();
    return;
  }

  // Let the CSS closing animation play before actually closing.
  dialog.classList.add('is-closing');
  const delay = dialog.id === 'menu-dialog' ? 230 : 190;
  window.setTimeout(() => {
    dialog.classList.remove('is-closing');
    if (dialog.open) dialog.close();
    unlockScroll();
  }, delay);
};

/** Escape and backdrop clicks use the animated close; closing unlocks scroll. */
export const wireDialog = (dialog: HTMLDialogElement | null) => {
  if (!dialog) return;
  dialog.addEventListener('cancel', (event) => {
    event.preventDefault();
    closeDialog(dialog);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) closeDialog(dialog);
  });
  dialog.addEventListener('close', unlockScroll);
};
