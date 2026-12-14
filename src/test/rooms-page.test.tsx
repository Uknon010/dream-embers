import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import RoomsPage from "@/pages/RoomsPage";
import { supabase } from "@/integrations/supabase/client";
import { createQueryChain } from "./supabase-mock";

vi.mock("@/components/AppShell", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/integrations/supabase/client", () => ({
  isSupabaseConfigured: true,
  supabase: { from: vi.fn() },
}));

const replies: Record<string, string | null> = {};
let failingRoom: string | null = null;

const renderRooms = () =>
  render(
    <MemoryRouter>
      <RoomsPage />
    </MemoryRouter>,
  );

describe("RoomsPage", () => {
  beforeEach(() => {
    const now = Date.now();
    Object.keys(replies).forEach((key) => delete replies[key]);
    replies["late-night"] = new Date(now - 2 * 60_000).toISOString();
    replies["night-music"] = new Date(now - 10 * 60_000).toISOString();
    replies.gaming = new Date(now - 45 * 60_000).toISOString();
    failingRoom = null;

    const fromMock = vi.mocked(supabase.from);
    fromMock.mockReset();
    fromMock.mockImplementation(((table: string) =>
      createQueryChain((state) => {
        if (table !== "messages") return { data: null, error: null };
        const roomId = String(state.room_slug ?? "");
        if (failingRoom === roomId) return { data: null, error: { message: "offline" } };
        const createdAt = replies[roomId];
        return { data: createdAt ? { created_at: createdAt } : null, error: null };
      })) as unknown as typeof supabase.from);
  });

  it("spotlights Tonight's main room and keeps After Hours & Night Music in Also open tonight", async () => {
    renderRooms();

    expect(screen.getAllByText("Checking activity…").length).toBeGreaterThan(0);

    const mainSection = await screen.findByRole("region", { name: "Tonight's main room" });
    expect(within(mainSection).getByRole("heading", { name: "Late Night Thoughts" })).toBeInTheDocument();
    expect(within(mainSection).getByText("Last reply 2m ago")).toBeInTheDocument();

    const ctaLink = within(mainSection).getByRole("link", { name: /Join tonight's room/i });
    expect(ctaLink).toHaveAttribute("href", "/rooms/late-night");

    const alsoOpen = screen.getByRole("region", { name: "Also open tonight" });
    const secondaryLinks = within(alsoOpen).getAllByRole("link");
    expect(secondaryLinks).toHaveLength(2);
    expect(secondaryLinks[0]).toHaveTextContent("After Hours");
    expect(secondaryLinks[0]).toHaveTextContent("Quiet for now");
    expect(secondaryLinks[1]).toHaveTextContent("Night Music");
    expect(secondaryLinks[1]).toHaveTextContent("Last reply 10m ago");
  });

  it("promotes After Hours to Tonight's main room when it has the most recent message", async () => {
    const now = Date.now();
    replies["late-night"] = new Date(now - 25 * 60_000).toISOString();
    replies["after-hours"] = new Date(now - 60_000).toISOString();

    renderRooms();

    const mainSection = await screen.findByRole("region", { name: "Tonight's main room" });
    expect(await within(mainSection).findByRole("heading", { name: "After Hours" })).toBeInTheDocument();
    expect(within(mainSection).getByText("Last reply 1m ago")).toBeInTheDocument();
    expect(within(mainSection).getByRole("link", { name: /Join tonight's room/i })).toHaveAttribute(
      "href",
      "/rooms/after-hours",
    );

    const alsoOpen = screen.getByRole("region", { name: "Also open tonight" });
    const secondaryLinks = within(alsoOpen).getAllByRole("link");
    expect(secondaryLinks).toHaveLength(2);
    expect(secondaryLinks[0]).toHaveTextContent("Late Night Thoughts");
    expect(secondaryLinks[1]).toHaveTextContent("Night Music");
  });

  it("collapses remaining default rooms by default and expands them via the More rooms toggle", async () => {
    renderRooms();

    await screen.findByRole("region", { name: "Tonight's main room" });

    const moreSection = screen.getByRole("region", { name: "More rooms" });
    const toggle = within(moreSection).getByRole("button", { name: /More rooms/i });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("heading", { name: "Philosophy" })).not.toBeInTheDocument();
    expect(screen.queryByRole("heading", { name: "Gaming Sanctum" })).not.toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "true");
    expect(within(moreSection).getByRole("heading", { name: "Philosophy" })).toBeInTheDocument();
    expect(within(moreSection).getByRole("heading", { name: "Gaming Sanctum" })).toBeInTheDocument();
    expect(within(moreSection).getByRole("heading", { name: "Deep Tech" })).toBeInTheDocument();

    fireEvent.click(toggle);
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(screen.queryByRole("heading", { name: "Philosophy" })).not.toBeInTheDocument();
  });

  it("searches and filters across all rooms even when More rooms is collapsed", async () => {
    renderRooms();

    await screen.findByRole("region", { name: "Tonight's main room" });
    expect(screen.queryByRole("heading", { name: "Gaming Sanctum" })).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search rooms" }), {
      target: { value: "Gaming" },
    });
    expect(screen.getByRole("heading", { name: "Gaming Sanctum" })).toBeInTheDocument();

    fireEvent.change(screen.getByRole("searchbox", { name: "Search rooms" }), {
      target: { value: "" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Philosophy" }));
    expect(screen.getByRole("heading", { name: "Philosophy" })).toBeInTheDocument();
  });

  it("shows an error state honestly when activity cannot be loaded", async () => {
    failingRoom = "gaming";
    renderRooms();

    expect((await screen.findAllByText("Activity unavailable")).length).toBeGreaterThan(0);
    const mainSection = screen.getByRole("region", { name: "Tonight's main room" });
    expect(within(mainSection).getByRole("heading", { name: "Late Night Thoughts" })).toBeInTheDocument();
  });
});
