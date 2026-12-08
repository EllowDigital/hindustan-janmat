import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { RecordsPage } from "@/components/cms/RecordsPage";

const calls = vi.hoisted(() => ({ list: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/lib/cms/records.functions", () => ({
  listRecords: calls.list,
  saveRecord: vi.fn(),
  deleteRecord: vi.fn(),
  updateContact: vi.fn(),
}));

function wrap(client: QueryClient, table: "categories" | "tags" = "categories") {
  return (
    <QueryClientProvider client={client}>
      <RecordsPage table={table} title={table} />
    </QueryClientProvider>
  );
}

describe("CMS list navigation", () => {
  beforeEach(() => {
    calls.list.mockReset();
  });
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it("coalesces rapid search typing into one request for the final input", async () => {
    calls.list.mockResolvedValue({ rows: [], count: 0 });
    render(wrap(new QueryClient()));
    await waitFor(() => expect(calls.list).toHaveBeenCalledTimes(1));
    vi.useFakeTimers();
    const input = screen.getByRole("textbox", { name: "Search categories" });
    fireEvent.change(input, { target: { value: "L" } });
    fireEvent.change(input, { target: { value: "Lucknow" } });
    expect(calls.list).toHaveBeenCalledTimes(1);
    await act(async () => {
      vi.advanceTimersByTime(250);
    });
    expect(calls.list).toHaveBeenCalledTimes(2);
    expect(calls.list).toHaveBeenLastCalledWith({
      data: { table: "categories", page: 0, q: "Lucknow" },
    });
  });

  it("keeps existing records while the next search is pending", async () => {
    const client = new QueryClient();
    calls.list.mockResolvedValueOnce({ rows: [{ id: "one", name_hi: "Local desk" }], count: 1 });
    render(wrap(client));
    await screen.findByText("Local desk");
    calls.list.mockImplementation(() => new Promise(() => {}));
    fireEvent.change(screen.getByRole("textbox", { name: "Search categories" }), {
      target: { value: "city" },
    });
    await waitFor(() => expect(calls.list).toHaveBeenCalledTimes(2));
    expect(screen.getByText("Local desk")).toBeInTheDocument();
    client.clear();
  });

  it("never reuses category records for the tags section", async () => {
    const client = new QueryClient();
    calls.list.mockResolvedValueOnce({ rows: [{ id: "one", name_hi: "Local desk" }], count: 1 });
    const view = render(wrap(client));
    await screen.findByText("Local desk");
    calls.list.mockImplementation(() => new Promise(() => {}));
    view.rerender(wrap(client, "tags"));
    await waitFor(() => expect(calls.list).toHaveBeenCalledTimes(2));
    expect(screen.queryByText("Local desk")).not.toBeInTheDocument();
    client.clear();
  });
});
