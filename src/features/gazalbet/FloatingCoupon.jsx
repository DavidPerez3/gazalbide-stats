import { useLayoutEffect, useRef } from 'react';
import { createPortal } from 'react-dom';

export default function FloatingCoupon({ count, odds, feedbackId, source, onOpen }) {
  const button = useRef(null);
  const marker = useRef(null);
  useLayoutEffect(() => {
    if (!source || !feedbackId || !button.current || !marker.current || window.matchMedia?.("(prefers-reduced-motion: reduce)")?.matches) return;
    const target = button.current.getBoundingClientRect();
    const animation = marker.current.animate?.([
      { transform: "translate(-50%, -50%) scale(1)", opacity: .9 },
      { transform: `translate(calc(-50% + ${target.left + target.width / 2 - source.x}px), calc(-50% + ${target.top + target.height / 2 - source.y}px)) scale(.35)`, opacity: 0 },
    ], { duration: 380, easing: "cubic-bezier(.2,.7,.25,1)" });
    return () => animation?.cancel();
  }, [source, feedbackId]);
  if (!count) return null;
  return createPortal(<div className="gazalbet-coupon-dock"><button ref={button} key={feedbackId || 'idle'} type="button" className={`gazalbet-floating-slip${feedbackId ? " gazalbet-slip-pulse" : ""}`} onClick={onOpen} aria-label={`Abrir boleto: ${count} ${count === 1 ? 'selección' : 'selecciones'}`}>
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M3 5h18v4a3 3 0 0 0 0 6v4H3v-4a3 3 0 0 0 0-6V5Z"/><path d="M15 5v3m0 3v2m0 3v3"/></svg><span>Boleto · {count} {count === 1 ? 'selección' : 'selecciones'}</span><strong>{count > 1 ? odds.toFixed(2) : ''}</strong>
  </button>{source && feedbackId && <span ref={marker} className="gazalbet-ticket-flight" aria-hidden="true" style={{left:source.x,top:source.y}}>✓</span>}</div>, document.body);
}
