/**
 * The small helpers the page uses on its own elements: finding one, following a link, showing or
 * hiding one, offering a validation in use or greyed.
 */

/** The element of the page a selector names, which index.html always holds. */
export const element = <Element extends HTMLElement = HTMLElement>(selector: string) =>
  document.querySelector<Element>(selector)!;

/** Runs an action when a link is followed, in place of the browser's navigation; greyed, it leads nowhere yet. */
export const onFollow = (link: HTMLAnchorElement, action: () => void) =>
  link.addEventListener('click', (event) => {
    event.preventDefault();
    if (link.getAttribute('aria-disabled') === 'true') return;
    action();
  });

/**
 * Offers a validation in use, or greyed and out of use: shown either way, so that the visitor sees
 * where the step leads, but out of the keyboard's way and followed nowhere until it can be.
 */
export function setEnabled(link: HTMLAnchorElement, enabled: boolean): void {
  if (enabled) {
    link.removeAttribute('aria-disabled');
    link.removeAttribute('tabindex');
  } else {
    link.setAttribute('aria-disabled', 'true');
    link.tabIndex = -1;
  }
}

/** Shows or hides an element, and the paragraph that holds it alone, so that no empty line is left. */
export function setShown(shown: HTMLElement, visible: boolean): void {
  shown.hidden = !visible;
  const holder = shown.parentElement!;
  if (holder.tagName === 'P' && holder.childElementCount === 1) holder.hidden = !visible;
}
