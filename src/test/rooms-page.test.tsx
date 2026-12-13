import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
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
    replies.philosophy = new Date(now - 2 * 60_000).toISOString();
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

  it("shows live relative activity and spots the most recently active rooms", async () => {
    renderRooms();

    expect(screen.getAllByText("Checking activity…").length).toBeGreaterThan(0);

    const spotlight = await screen.findByRole("region", { name: "Recently active rooms" });
    const spotlightLinks = within(spotlight).getAllByRole("link");
    expect(spotlightLinks).toHaveLength(3);
    expect(spotlightLinks[0]).toHaveTextContent("Philosophy");
    expect(spotlightLinks[1]).toHaveTextContent("Night Music");
    expect(spotlightLinks[2]).toHaveTextContent("Gaming Sanctum");
    expect(within(spotlight).getByText("Last reply 2m ago")).toBeInTheDocument();
  });

  it("lists After Hours and shows quiet rooms honestly", async () => {
    renderRooms();

    expect(await screen.findByRole("heading", { name: "After Hours" })).toBeInTheDocument();
    await screen.findByRole("region", { name: "Recently active rooms" });
    expect(screen.getAllByText("Quiet for now").length).toBeGreaterThan(0);
  });

  it("shows an error state when activity cannot be loaded", async () => {
    failingRoom = "gaming";
    renderRooms();

    expect((await screen.findAllByText("Activity unavailable")).length).toBeGreaterThan(0);
    expect(screen.queryByRole("region", { name: "Recently active rooms" })).not.toBeInTheDocument();
  });
});
