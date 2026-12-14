import { beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import type { ReactNode } from "react";
import ChatRoom from "@/pages/ChatRoom";
import { supabase } from "@/integrations/supabase/client";
import { createQueryChain } from "./supabase-mock";

const toastMock = vi.fn();

vi.mock("@/components/AppShell", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock("@/contexts/AuthContext", () => ({
  useAuth: () => ({ user: null, profile: null, loading: false }),
}));

vi.mock("@/hooks/use-toast", () => ({
  useToast: () => ({ toast: toastMock }),
}));

vi.mock("@/integrations/supabase/client", () => {
  const channelMock = {
    on: vi.fn(),
    subscribe: vi.fn(),
  };
  channelMock.on.mockReturnValue(channelMock);
  channelMock.subscribe.mockReturnValue(channelMock);

  return {
    isSupabaseConfigured: true,
    supabase: {
      from: vi.fn(),
      channel: vi.fn(() => channelMock),
      removeChannel: vi.fn(),
    },
  };
});

describe("ChatRoom", () => {
  beforeEach(() => {
    toastMock.mockReset();
    const fromMock = vi.mocked(supabase.from);
    fromMock.mockReset();
    fromMock.mockImplementation((() =>
      createQueryChain(() => ({ data: [], error: null }))) as unknown as typeof supabase.from);
  });

  it("shows a quiet Invite a friend button in empty rooms that copies window.location.href", async () => {
    const writeTextMock = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText: writeTextMock },
    });

    render(
      <MemoryRouter initialEntries={["/rooms/late-night"]}>
        <Routes>
          <Route path="/rooms/:roomId" element={<ChatRoom />} />
        </Routes>
      </MemoryRouter>,
    );

    const inviteButton = await screen.findByRole("button", { name: /Invite a friend/i });
    fireEvent.click(inviteButton);

    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledWith(window.location.href);
    });
    expect(toastMock).toHaveBeenCalledWith({ title: "Room link copied" });
  });
});
