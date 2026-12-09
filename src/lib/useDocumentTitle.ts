import { useEffect } from 'react';

/** Sets the browser tab title for the current page (WCAG 2.4.2). */
export function useDocumentTitle(title: string) {
  useEffect(() => {
    document.title = `${title} · Bidify`;
  }, [title]);
}
