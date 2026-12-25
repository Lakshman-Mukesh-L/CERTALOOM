import { useEffect } from 'react';
import { isExternalUrl } from '@certaloom/shared';
import { IS_DESKTOP, openExternal } from '../platform';

/**
 * Desktop only: links to other sites open in the system browser, never inside the app window.
 * lib.rs also blocks navigation away from the app, so this is the friendly half of that rule.
 */
export function DesktopLinkGuard() {
  useEffect(() => {
    if (!IS_DESKTOP) return;
    const onClick = (event: MouseEvent) => {
      if (event.defaultPrevented || event.button !== 0) return;
      const anchor = (event.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null;
      if (!anchor) return;
      const href = anchor.getAttribute('href') ?? '';
      if (!isExternalUrl(href, window.location.origin)) return;
      event.preventDefault();
      void openExternal(new URL(href, window.location.origin).toString());
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
