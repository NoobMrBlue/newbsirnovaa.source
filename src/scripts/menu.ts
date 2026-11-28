// The side menu sheet, its "My work" sub-list, the About dialog it opens, and
// the creative-tools "View Full" dialog.
import { closeDialog, getDialog, openDialog, reducedMotion } from './dialogs';

export const initMenu = () => {
  const menuDialog = getDialog('menu-dialog');
  const aboutDialog = getDialog('about-dialog');
  const toolsDialog = getDialog('tools-dialog');
  const menuTrigger = document.getElementById('menu-trigger');

  menuTrigger?.addEventListener('click', () => {
    if (menuDialog?.open) {
      closeDialog(menuDialog);
      return;
    }
    openDialog(menuDialog);
    menuTrigger.setAttribute('aria-expanded', 'true');
    menuTrigger.setAttribute('aria-label', 'Close menu');
  });

  menuDialog?.addEventListener('close', () => {
    menuTrigger?.setAttribute('aria-expanded', 'false');
    menuTrigger?.setAttribute('aria-label', 'Open menu');
  });

  document.querySelector('[data-close-menu]')?.addEventListener('click', () => closeDialog(menuDialog));

  // Close the sheet after following one of its links.
  menuDialog?.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', () => closeDialog(menuDialog));
  });

  // "My work" expands an inline list of choices.
  const myWorkTrigger = document.getElementById('mywork-trigger');
  const myWorkChoices = document.getElementById('mywork-choices');
  myWorkTrigger?.addEventListener('click', () => {
    const open = myWorkTrigger.getAttribute('aria-expanded') === 'true';
    myWorkTrigger.setAttribute('aria-expanded', String(!open));
    myWorkChoices?.classList.toggle('is-open', !open);
    myWorkChoices?.setAttribute('aria-hidden', String(open));
  });

  // About: close the menu first, then open the About card once it has slid away.
  document.getElementById('about-trigger')?.addEventListener('click', () => {
    closeDialog(menuDialog);
    window.setTimeout(() => openDialog(aboutDialog), reducedMotion.matches ? 0 : 250);
  });
  document.querySelector('[data-close-about]')?.addEventListener('click', () => closeDialog(aboutDialog));

  // If the About photo is missing, hide it and let the text take its space.
  const photo = document.querySelector<HTMLImageElement>('.about-photo');
  if (photo) {
    const hidePhoto = () => {
      photo.hidden = true;
      photo.parentElement?.classList.add('no-photo');
    };
    if (photo.complete && photo.naturalWidth === 0 && photo.currentSrc) hidePhoto();
    else photo.addEventListener('error', hidePhoto);
  }

  // Creative tools: "View Full" opens the complete list.
  document.getElementById('tools-full-trigger')?.addEventListener('click', () => openDialog(toolsDialog));
  toolsDialog?.querySelector('[data-close-tools]')?.addEventListener('click', () => closeDialog(toolsDialog));
};
