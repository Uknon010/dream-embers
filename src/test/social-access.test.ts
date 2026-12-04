import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";

const sharedAccessMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261201000003_scope_shared_social_reads.sql"),
  "utf8",
);
const relatedRecordsMigration = readFileSync(
  resolve(process.cwd(), "supabase/migrations/20261201000004_scope_social_records_to_profiles.sql"),
  "utf8",
);

describe("shared social access rules", () => {
  it("exposes public profile fields without exposing private profile fields", () => {
    expect(sharedAccessMigration).toContain(
      "GRANT SELECT (user_id, username, bio, interests, avatar_url, created_at)",
    );
    expect(sharedAccessMigration).not.toContain("is_anonymous");
    expect(sharedAccessMigration).not.toContain("updated_at");
  });

  it("limits profile, comment, and room-message writes to their owner", () => {
    expect(sharedAccessMigration).toMatch(
      /CREATE POLICY "Users can insert their own profile"[\s\S]*?WITH CHECK \(\(select auth\.uid\(\)\) = user_id\)/,
    );
    expect(sharedAccessMigration).toMatch(
      /CREATE POLICY "Users can update their own profile"[\s\S]*?WITH CHECK \(\(select auth\.uid\(\)\) = user_id\)/,
    );
    expect(sharedAccessMigration).toMatch(
      /CREATE POLICY "Users can add comments"[\s\S]*?WITH CHECK \(\(select auth\.uid\(\)\) = user_id\)/,
    );
    expect(sharedAccessMigration).toMatch(
      /CREATE POLICY "Users can delete their own comments"[\s\S]*?USING \(\(select auth\.uid\(\)\) = user_id\)/,
    );
    expect(sharedAccessMigration).toMatch(
      /CREATE POLICY "Authenticated users can insert messages"[\s\S]*?WITH CHECK \(\(select auth\.uid\(\)\) = user_id\)/,
    );
    expect(sharedAccessMigration).toMatch(
      /CREATE POLICY "Users can delete their own messages"[\s\S]*?USING \(\(select auth\.uid\(\)\) = user_id\)/,
    );
  });

  it("limits comments to existing posts and messages to listed rooms", () => {
    expect(sharedAccessMigration).toContain("WHERE p.id = post_comments.post_id");
    expect(sharedAccessMigration).toContain("WHERE r.slug = messages.room_slug");
  });

  it("requires social posts, follows, and skills to belong to real profiles", () => {
    expect(relatedRecordsMigration).toContain("profile_row.user_id = posts.user_id");
    expect(relatedRecordsMigration).toContain("follower_profile.user_id = user_follows.follower_id");
    expect(relatedRecordsMigration).toContain("followed_profile.user_id = user_follows.following_id");
    expect(relatedRecordsMigration).toContain("profile_row.user_id = user_skills.user_id");
  });
});