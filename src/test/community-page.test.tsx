import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import CommunityPage from "@/pages/CommunityPage";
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

const posts = [
  {
    id: "post-unanswered",
    user_id: "user-2",
    username: "mara",
    content: "A post waiting for a reply",
    tags: [],
    like_count: 1,
    comment_count: 0,
    created_at: new Date(Date.now() - 60_000).toISOString(),
  },
  {
    id: "post-answered",
    user_id: "user-3",
    username: "theo",
    content: "A post already answered",
    tags: [],
    like_count: 2,
    comment_count: 3,
    created_at: new Date(Date.now() - 120_000).toISOString(),
  },
];

const comments = [
  {
    id: "comment-1",
    post_id: "post-unanswered",
    user_id: "user-4",
    username: "inez",
    content: "An earlier reply",
    created_at: new Date(Date.now() - 30_000).toISOString(),
  },
];

const renderCommunity = (path = "/community") =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <CommunityPage />
    </MemoryRouter>,
  );

const mockTables = () => {
  vi.mocked(supabase.from).mockImplementation(((table: string) =>
    createQueryChain(() => {
      if (table === "posts") return { data: posts, error: null };
      if (table === "post_comments") return { data: comments, error: null };
      return { data: [], error: null };
    })) as unknown as typeof supabase.from);
};

describe("CommunityPage", () => {
  beforeEach(() => {
    vi.mocked(supabase.from).mockReset();
    mockTables();
  });

  it("filters to posts with no replies in the Waiting for a reply tab", async () => {
    renderCommunity();

    expect(await screen.findByText("A post waiting for a reply")).toBeInTheDocument();
    expect(screen.getByText("A post already answered")).toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: /Waiting for a reply/i }));

    await waitFor(() => {
      expect(screen.queryByText("A post already answered")).not.toBeInTheDocument();
    });
    expect(screen.getByText("A post waiting for a reply")).toBeInTheDocument();
  });

  it("expands and loads replies for a ?post= deep link and scrolls to it", async () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;

    renderCommunity("/community?post=post-unanswered");

    expect(await screen.findByText("A post waiting for a reply")).toBeInTheDocument();
    await waitFor(() => expect(scrollIntoView).toHaveBeenCalled());
    expect(await screen.findByText("An earlier reply")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("Add a comment...")).toBeInTheDocument();
  });

  it("shows the quick one-line check-in and after-work prompt chips", async () => {
    renderCommunity();

    fireEvent.click(await screen.findByRole("button", { name: /Share something with the community/i }));

    expect(screen.getByRole("button", { name: "One-line check-in" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "After class/work vent" })).toBeInTheDocument();
  });
});
