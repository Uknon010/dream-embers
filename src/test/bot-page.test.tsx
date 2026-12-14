import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import BotPage from "@/pages/BotPage";
import { supabase } from "@/integrations/supabase/client";
import { createQueryChain } from "./supabase-mock";

vi.mock("@/components/AppShell", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/contexts/AuthContext", () => {
  const user = { id: "user-1", email: "tester@example.com" };
  const profile = { username: "tester", bio: "", interests: [], avatar_url: null };
  return { useAuth: () => ({ user, profile, loading: false }) };
});

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: vi.fn() }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  isSupabaseConfigured: true,
  supabase: { from: vi.fn() },
}));

const renderBot = () =>
  render(
    <MemoryRouter>
      <BotPage />
    </MemoryRouter>,
  );

describe("BotPage", () => {
  beforeEach(() => {
    vi.mocked(supabase.from).mockReset();
  });

  it("shows the warm-ember greeting and suggested prompts", async () => {
    vi.mocked(supabase.from).mockImplementation((() =>
      createQueryChain(() => ({ data: null, error: null }))) as unknown as typeof supabase.from);

    renderBot();

    expect(screen.getByText(/Hi, I'm Aether/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "What room suits a quiet night?" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Who might need a reply today?" })).toBeInTheDocument();
    expect(await screen.findByText(/Human conversations/)).toBeInTheDocument();
  });

  it("links the Find someone to reply to action to an unanswered community post", async () => {
    vi.mocked(supabase.from).mockImplementation(((table: string) =>
      createQueryChain(() => {
        if (table === "posts") {
          return {
            data: { id: "post-1", content: "A quiet post waiting for a reply", username: "mara" },
            error: null,
          };
        }
        return { data: null, error: null };
      })) as unknown as typeof supabase.from);

    renderBot();

    expect(await screen.findByText("Waiting for a reply from mara")).toBeInTheDocument();
    const link = await screen.findByRole("link", { name: /Reply/i });
    expect(link).toHaveAttribute("href", "/community?post=post-1");
    expect(screen.getByText("A quiet post waiting for a reply")).toBeInTheDocument();
  });

  it("falls back to the community board when no unanswered post is available", async () => {
    vi.mocked(supabase.from).mockImplementation((() =>
      createQueryChain(() => ({ data: null, error: null }))) as unknown as typeof supabase.from);

    renderBot();

    expect(await screen.findByText(/Human conversations/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Visit board/i })).toHaveAttribute("href", "/community");
  });
});
