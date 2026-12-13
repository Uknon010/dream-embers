import { describe, expect, it, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import type { ReactNode } from "react";
import { AppRoutes } from "@/App";

vi.mock("@/contexts/AuthContext", () => ({
  AuthProvider: ({ children }: { children: ReactNode }) => children,
  useAuth: () => ({
    user: null,
    session: null,
    loading: false,
    profile: null,
    signUp: vi.fn(),
    signIn: vi.fn(),
    signOut: vi.fn(),
  }),
}));

vi.mock("@/integrations/supabase/client", () => ({
  isSupabaseConfigured: true,
  supabase: {
    auth: {
      getSession: vi.fn(),
      onAuthStateChange: vi.fn(),
      signInWithOAuth: vi.fn(),
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
      signOut: vi.fn(),
    },
    from: vi.fn(),
  },
}));

const renderAt = (path: string) =>
  render(
    <MemoryRouter initialEntries={[path]}>
      <AppRoutes />
    </MemoryRouter>,
  );

describe("app routing", () => {
  it("renders the landing page at /", async () => {
    renderAt("/");
    expect(await screen.findByRole("heading", { name: "A quieter place to talk." })).toBeInTheDocument();
  });

  it("redirects /index to the landing page", async () => {
    renderAt("/index");
    expect(await screen.findByRole("heading", { name: "A quieter place to talk." })).toBeInTheDocument();
  });

  it("renders the login route", async () => {
    renderAt("/login");
    expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Continue with Google/i })).toBeInTheDocument();
  });

  it("renders the signup route", async () => {
    renderAt("/signup");
    expect(await screen.findByRole("heading", { name: "Create your account" })).toBeInTheDocument();
  });

  it("renders NotFound for unknown routes", async () => {
    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    renderAt("/does-not-exist");
    expect(await screen.findByText("404")).toBeInTheDocument();
    expect(screen.getByText("Oops! Page not found")).toBeInTheDocument();
    errorSpy.mockRestore();
  });
});
