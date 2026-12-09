import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Info } from 'lucide-react';
import { glossary, GlossaryKey } from '../../lib/glossary';

/**
 * A small (i) button that explains a term in plain language.
 * Opens on hover, keyboard focus or tap; Escape or tapping elsewhere closes it.
 * Rendered in a portal so cards with overflow:hidden can't clip it.
 */
export function InfoTip({ term, className = '' }: { term: GlossaryKey; className?: string }) {
  const entry = glossary[term];
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  useLayoutEffect(() => {
    if (!open || !btn.current) return;
    const r = btn.current.getBoundingClientRect();
    const width = 256;
    const left = Math.min(Math.max(8, r.left + r.width / 2 - width / 2), window.innerWidth - width - 8);
    const below = r.bottom + 8 + 120 < window.innerHeight;
    setPos({ top: below ? r.bottom + 8 : r.top - 8, left });
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    const onDown = (e: PointerEvent) => {
      if (btn.current && !btn.current.contains(e.target as Node)) setOpen(false);
    };
    const onScroll = () => setOpen(false);
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    window.addEventListener('scroll', onScroll, true);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
      window.removeEventListener('scroll', onScroll, true);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btn}
        type="button"
        aria-label={`What is ${entry.term.toLowerCase()}?`}
        aria-describedby={open ? id : undefined}
        aria-expanded={open}
        onClick={() => setOpen(true)}
        onMouseEnter={() => setOpen(true)}
        onMouseLeave={() => setOpen(false)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        className={`inline-flex items-center justify-center align-middle w-6 h-6 -m-1 rounded-full text-muted hover:text-neon-cyan ${className}`}
      >
        <Info size={14} aria-hidden="true" />
      </button>
      {open &&
        pos &&
        createPortal(
          <div
            id={id}
            role="tooltip"
            style={{ top: pos.top, left: pos.left, width: 256 }}
            className={`fixed z-[60] rounded-md border border-neon-blue/40 bg-dark-blue p-3 text-sm text-white shadow-lg ${
              pos.top < (btn.current?.getBoundingClientRect().top ?? 0) ? '-translate-y-full' : ''
            }`}
          >
            <p className="font-semibold text-neon-cyan mb-1">{entry.term}</p>
            <p className="text-white/90 leading-snug">{entry.text}</p>
          </div>,
          document.body,
        )}
    </>
  );
}
