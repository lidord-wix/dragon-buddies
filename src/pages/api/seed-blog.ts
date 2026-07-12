// Dev-only Wix Blog seeder.
//
// WHY THIS EXISTS: creating blog posts requires the app's elevated
// (admin) permissions, and `auth.elevate` only works inside the running Wix
// app runtime — a standalone Node script has no app instance. So the most
// reliable way to seed real posts is a route that runs in that runtime.
//
// HOW TO USE (once the Wix Blog app is enabled in the dashboard):
//   1. npm run dev
//   2. curl "http://localhost:4321/api/seed-blog?secret=hatch-the-dragons"
//      (dev prints the exact local URL/port on start)
//   3. The curated posts in src/data/blog-posts.ts are created + published.
//      Re-running is safe: posts whose slug/title already exist are skipped.
//
// SAFETY: returns 404 unless running under `wix dev` (import.meta.env.DEV), so
// it can never execute on the released site. It is safe to delete this file
// after seeding — nothing else imports it.

import type { APIRoute } from "astro";
import { draftPosts, posts } from "@wix/blog";
import { members } from "@wix/members";
import { auth } from "@wix/essentials";
import { SEED_POSTS, blocksToRicos, estimateMinutesToRead } from "../../data/blog-posts";

const SECRET = "hatch-the-dragons";

export const GET: APIRoute = async ({ url }) => {
  if (!import.meta.env.DEV) {
    return new Response("Not found", { status: 404 });
  }
  if (url.searchParams.get("secret") !== SECRET) {
    return json({ error: "Provide ?secret=hatch-the-dragons" }, 401);
  }

  try {
    // Collect existing slugs/titles so re-runs don't create duplicates.
    const existing = new Set<string>();
    try {
      const query = auth.elevate(posts.queryPosts);
      const { items } = await query().limit(100).find();
      for (const p of items ?? []) {
        if (p.slug) existing.add(p.slug.toLowerCase());
        if (p.title) existing.add(p.title.toLowerCase());
      }
    } catch (probeErr: any) {
      // Blog app not installed yet — surface a clear message.
      return json(
        {
          error:
            "Wix Blog app is not installed on this site. Enable it in the dashboard (Add Apps → Wix Blog), then re-run.",
          detail: probeErr?.message ?? String(probeErr),
        },
        409,
      );
    }

    // Blog posts require an owner (author). Use the site's first member
    // (the owner) rather than hardcoding an ID.
    let memberId: string | undefined;
    try {
      const listMembers = auth.elevate(members.listMembers);
      const { members: siteMembers } = await listMembers({ paging: { limit: 1 } });
      memberId = siteMembers?.[0]?._id ?? undefined;
    } catch (memberErr) {
      console.error("[blog:seed] member lookup failed:", memberErr);
    }
    if (!memberId) {
      return json(
        { error: "No site member found to use as the post author. Add a member, then re-run." },
        409,
      );
    }

    const createDraft = auth.elevate(draftPosts.createDraftPost);
    const publish = auth.elevate(draftPosts.publishDraftPost);

    const created: string[] = [];
    const skipped: string[] = [];

    for (const post of SEED_POSTS) {
      if (existing.has(post.slug.toLowerCase()) || existing.has(post.title.toLowerCase())) {
        skipped.push(post.slug);
        continue;
      }

      const draft = await createDraft({
        title: post.title,
        excerpt: post.excerpt,
        memberId,
        seoSlug: post.slug,
        hashtags: [post.topic],
        minutesToRead: estimateMinutesToRead(post.blocks),
        richContent: blocksToRicos(post.blocks) as any,
      });

      const draftId = (draft as any)?.draftPost?._id ?? (draft as any)?._id;
      if (draftId) {
        await publish(draftId);
        created.push(post.slug);
      }
    }

    return json({ ok: true, created, skipped });
  } catch (err: any) {
    console.error("[blog:seed] failed:", err);
    return json({ error: err?.message ?? String(err) }, 500);
  }
};

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body, null, 2), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}
