import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ReactNode } from "react";
import { RecordsPage } from "@/components/cms/RecordsPage";

const calls = vi.hoisted(() => ({ list: vi.fn(), update: vi.fn(), remove: vi.fn() }));
vi.mock("@tanstack/react-start", () => ({ useServerFn: (fn: unknown) => fn }));
vi.mock("@tanstack/react-router", () => ({
  Link: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));
vi.mock("@/lib/cms/records.functions", () => ({
  listRecords: calls.list,
  saveRecord: vi.fn(),
  deleteRecord: calls.remove,
  updateContact: calls.update,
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
    calls.update.mockReset();
    calls.remove.mockReset();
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

  it("requests the selected article status and language before pagination", async () => {
    calls.list.mockResolvedValue({ rows: [], count: 0 });
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RecordsPage
          table="articles"
          title="Articles"
          articleFilters={{ q: "", status: "in_review", language: "hi", page: 3 }}
          onArticleFiltersChange={vi.fn()}
        />
      </QueryClientProvider>,
    );
    await waitFor(() =>
      expect(calls.list).toHaveBeenCalledWith({
        data: { table: "articles", page: 2, q: "", status: "in_review", language: "hi" },
      }),
    );
  });

  it("shows contact-update failures and allows a retry without losing the message", async () => {
    calls.list.mockResolvedValue({
      rows: [{ id: "message-one", subject: "Reader enquiry", status: "new" }],
      count: 1,
    });
    calls.update.mockRejectedValueOnce(new Error("Message update failed."));
    render(
      <QueryClientProvider client={new QueryClient()}>
        <RecordsPage table="contact_messages" title="Contact inbox" />
      </QueryClientProvider>,
    );
    fireEvent.click(await screen.findByRole("button", { name: "Mark read" }));
    await screen.findByRole("alert");
    expect(screen.getByText("Reader enquiry")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Mark read" })).toBeEnabled();
    calls.update.mockResolvedValueOnce({ ok: true });
    fireEvent.click(screen.getByRole("button", { name: "Mark read" }));
    await waitFor(() => expect(calls.update).toHaveBeenCalledTimes(2));
    expect(calls.update).toHaveBeenLastCalledWith({ data: { id: "message-one", status: "read" } });
  });

  it("does not delete a record until its confirmation is accepted", async () => {
    calls.list.mockResolvedValue({ rows: [{ id: "one", name_hi: "Local desk" }], count: 1 });
    calls.remove.mockResolvedValue({ ok: true });
    render(wrap(new QueryClient()));
    fireEvent.click(await screen.findByRole("button", { name: "Delete record" }));
    expect(calls.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(calls.remove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Delete record" }));
    fireEvent.click(screen.getByRole("button", { name: "Delete permanently" }));
    await waitFor(() =>
      expect(calls.remove).toHaveBeenCalledExactlyOnceWith({
        data: { table: "categories", id: "one" },
      }),
    );
  });
});
