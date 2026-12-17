import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import GazalBetDialog from "./GazalBetDialog.jsx";

afterEach(cleanup);

it("locks background scrolling while the coupon is open and restores prior styles on dismissal", () => {
  const before = document.body.style.overflow;
  const onDismiss = vi.fn();
  const view = render(<GazalBetDialog onDismiss={onDismiss} saving={false}><p>Selecciones</p></GazalBetDialog>);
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
  render(<GazalBetDialog onDismiss={onDismiss} saving><p>Confirmando</p></GazalBetDialog>);
  const dialog = screen.getByRole("dialog");
  expect(screen.getByRole("button", { name: "Cerrar boleto" }).disabled).toBe(true);
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(onDismiss).not.toHaveBeenCalled();
});

it("uses the same scroll lock when creating a selection and releases it on Escape", () => {
  const onDismiss = vi.fn();
  const view = render(<GazalBetDialog variant="builder" onDismiss={onDismiss}><input aria-label="Línea" type="range" /></GazalBetDialog>);
  const dialog = screen.getByRole("dialog", { name: "Elige tu mercado" });
  expect(dialog.classList.contains("gazalbet-dialog--builder")).toBe(true);
  expect(document.body.style.overflow).toBe("hidden");
  fireEvent(dialog, new Event("cancel", { cancelable: true }));
  expect(onDismiss).toHaveBeenCalledOnce();
  view.unmount();
  expect(document.body.style.overflow).toBe("");
});

it("retains page locking when the builder is replaced by the coupon", () => {
  const view = render(<GazalBetDialog key="builder" variant="builder" onDismiss={vi.fn()} />);
  view.rerender(<GazalBetDialog key="coupon" onDismiss={vi.fn()} />);
  expect(screen.getByRole("dialog", { name: "Tu boleto" })).toBeTruthy();
  expect(document.body.style.position).toBe("fixed");
  view.unmount();
  expect(document.body.style.position).toBe("");
});
