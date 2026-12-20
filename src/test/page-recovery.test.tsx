import { createElement, type ComponentType } from "react";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import { type ErrorComponentProps } from "@tanstack/react-router";
import { afterEach, expect, it, vi } from "vitest";
import { Route } from "@/routes/__root";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  cleanup();
});

it("retries a failed page with a fresh document instead of resetting a cached failed import", () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const ErrorView = Route.options.errorComponent as ComponentType<ErrorComponentProps>;
  const reset = vi.fn();
  render(
    createElement(ErrorView, {
      error: new Error("Failed to fetch dynamically imported module"),
      reset,
    }),
  );
  const reload = vi.fn();
  vi.stubGlobal("window", { location: { reload } });
  fireEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(reload).toHaveBeenCalledOnce();
  expect(reset).not.toHaveBeenCalled();
});
