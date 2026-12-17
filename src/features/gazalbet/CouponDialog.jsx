import { useLayoutEffect, useRef } from "react";
import { createPortal } from "react-dom";

export default function CouponDialog({ children, onDismiss, saving }) {
  const ref = useRef(null);
  useLayoutEffect(() => {
    const dialog = ref.current;
    const body = document.body;
    const previous = { position: body.style.position, top: body.style.top, left: body.style.left, width: body.style.width, overflow: body.style.overflow };
    const x = window.scrollX, y = window.scrollY;
    // Lock the page, including iOS Safari, without losing the selection's scroll position.
    Object.assign(body.style, { position: "fixed", top: `-${y}px`, left: `-${x}px`, width: "100%", overflow: "hidden" });
    if (typeof dialog.showModal === "function") dialog.showModal();
    else dialog.setAttribute("open", "");
    return () => {
      if (typeof dialog.close === "function" && dialog.open) dialog.close();
      else dialog.removeAttribute("open");
      Object.assign(body.style, previous);
      if (window.scrollX !== x || window.scrollY !== y) window.scrollTo(x, y);
    };
  }, []);
  return createPortal(
    <dialog ref={ref} className="gazalbet-slip gazalbet-coupon-dialog" aria-labelledby="gazalbet-coupon-title"
      onCancel={event => { event.preventDefault(); if (!saving) onDismiss(); }}
      onClick={event => { if (event.target === event.currentTarget && !saving) onDismiss(); }}>
      <div className="gazalbet-coupon-dialog__content">
        <header className="gazalbet-coupon-dialog__header">
          <h2 id="gazalbet-coupon-title">Tu boleto</h2>
          <button type="button" className="gazalbet-slip__close" aria-label="Cerrar boleto" disabled={saving} onClick={onDismiss}>×</button>
        </header>
        {children}
      </div>
    </dialog>, document.body);
}
