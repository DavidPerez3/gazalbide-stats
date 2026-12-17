import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import CouponDialog from "./CouponDialog.jsx";

afterEach(cleanup);

it("locks background scrolling while the coupon is open and restores prior styles on dismissal", () => {
  const before = document.body.style.overflow;
  const onDismiss = vi.fn();
  const view = render(<CouponDialog onDismiss={onDismiss} saving={false}><p>Selecciones</p></CouponDialog>);
  expect(document.body.style.position).toBe("fixed");
  expect(document.body.style.overflow).toBe("hidden");
  expect(screen.getByRole("dialog", { name: "Tu boleto" })).toBeTruthy();
  fireEvent.click(screen.getByRole("button", { name: "Cerrar boleto" }));
  expect(onDismiss).toHaveBeenCalledOnce();
  view.unmount();
  expect(document.body.style.overflow).toBe(before);
  expect(document.body.style.position).toBe("");
});

it("prevents dismissal during confirmation", () => {
  const onDismiss = vi.fn();
  render(<CouponDialog onDismiss={onDismiss} saving><p>Confirmando</p></CouponDialog>);
  const dialog = screen.getByRole("dialog");
  expect(screen.getByRole("button", { name: "Cerrar boleto" }).disabled).toBe(true);
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(onDismiss).not.toHaveBeenCalled();
});
