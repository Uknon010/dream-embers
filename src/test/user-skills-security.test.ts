import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const skillSecurityMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261201000005_secure_user_skill_progression.sql"),
  "utf8",
);
const profilePage = readFileSync(resolve(process.cwd(), "src/pages/ProfilePage.tsx"), "utf8");

describe("tracked skill progression security", () => {
  it("allows users to start tracking only at Level 1 with 0 XP", () => {
    expect(skillSecurityMigration).toMatch(
      /CREATE POLICY "Users can insert initial skills"[\s\S]*?WITH CHECK \([\s\S]*?\(select auth\.uid\(\)\) = user_id[\s\S]*?level = 1[\s\S]*?xp = 0/,
    );
  });

  it("removes authenticated users' direct update access to skill progress", () => {
    expect(skillSecurityMigration).toContain(
      'DROP POLICY IF EXISTS "Users can update their own skills" ON public.user_skills',
    );
    expect(skillSecurityMigration).toContain(
      "REVOKE UPDATE ON TABLE public.user_skills FROM authenticated",
    );
  });

  it("removes manual level-ups while keeping XP progress visible", () => {
    expect(profilePage).not.toContain("levelUpSkill");
    expect(profilePage).not.toMatch(/Level Up/);
    expect(profilePage).toContain("showProgress");
  });
});