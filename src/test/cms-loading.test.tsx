import { act } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { RouteProgress } from "@/components/loading/Loaders";

const state = vi.hoisted(() => ({ loading: false }));
vi.mock("@tanstack/react-router", async (original) => ({
  ...(await original<typeof import("@tanstack/react-router")>()),
  useRouterState: ({ select }: { select: (value: { isLoading: boolean }) => unknown }) =>
    select({ isLoading: state.loading }),
}));

it("hydrates safely when navigation loading differs from the server render", async () => {
  state.loading = false;
  const container = document.createElement("div");
  container.innerHTML = renderToString(<RouteProgress />);
  document.body.append(container);
  state.loading = true;
  const onRecoverableError = vi.fn();
  let root: ReturnType<typeof hydrateRoot> | undefined;
  try {
    await act(async () => {
      root = hydrateRoot(container, <RouteProgress />, { onRecoverableError });
    });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.querySelector('[role="progressbar"]')).not.toBeNull();
  } finally {
    await act(async () => root?.unmount());
    container.remove();
    state.loading = false;
  }
});
