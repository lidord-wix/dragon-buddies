// Wix Blog data layer.
//
// The Wix Blog app ships dormant on this site — exactly like Wix Gift Cards.
// Until it is enabled in the dashboard (Add Apps -> Wix Blog), the Blog SDK has
// no instance and `posts.queryPosts` throws "No blog instanceId found". So every
// read here is guarded and falls back to the curated posts in
// `src/data/blog-posts.ts`, which means:
//
//   - /blog and /blog/[slug] always render (great for previewing the design
//     before the app is installed), and
//   - the nav/footer Blog link only appears once there are REAL published posts
//     (see `blogHasLivePosts`), so the storefront never advertises an empty blog.
//
// Reads are elevated for permission safety, mirroring the About/FAQ CMS pages.
// Published Wix Blog posts store their body as Ricos rich content, which we turn
// into HTML with the same lightweight `renderRicos` walker the CMS pages use.

import { posts } from "@wix/blog";
import { auth } from "@wix/essentials";
import { renderRicos } from "./ricos";
import { resolveWixImageUrl } from "./wix-image";
import {
  SEED_POSTS,
  blocksToHtml,
  estimateMinutesToRead,
  type SeedPost,
} from "../data/blog-posts";

export interface BlogPostSummary {
  id: string;
  slug: string;
  title: string;
  excerpt: string;
  topic: string;
  publishedDate: string; // ISO
  minutesToRead: number;
  coverImageUrl: string | null;
}

export interface BlogPostDetail extends BlogPostSummary {
  bodyHtml: string;
}

// The RICH_CONTENT fieldset returns the Ricos body used on the detail page.
const RICH_CONTENT_FIELD = "RICH_CONTENT";

// Module-level TTL cache — opportunistic across requests on warm isolates,
// harmless on cold starts. Posts change rarely; 5 min keeps nav/list snappy.
// Errors are NOT cached so a transient failure doesn't lock out the blog.
const BLOG_TTL_MS = 5 * 60 * 1000;
let listCache: { at: number; data: BlogPostSummary[] } | null = null;
let inflightList: Promise<BlogPostSummary[]> | null = null;

function fallbackSummary(post: SeedPost): BlogPostSummary {
  return {
    id: `fallback-${post.slug}`,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt,
    topic: post.topic,
    publishedDate: post.publishedDate,
    minutesToRead: estimateMinutesToRead(post.blocks),
    coverImageUrl: null,
  };
}

const FALLBACK_SUMMARIES: BlogPostSummary[] = SEED_POSTS.map(fallbackSummary);

// The SDK deserializes blog timestamps to JS Date objects (REST returns ISO
// strings), so coerce to an ISO string for a stable, sortable value.
function toIso(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "string" && value) return value;
  return new Date(0).toISOString();
}

function mapLivePost(post: any): BlogPostSummary | null {
  if (!post?._id || !post?.slug || !post?.title) return null;
  const cover = post.media?.wixMedia?.image ?? post.heroImage ?? post.coverMedia?.image;
  const firstTag = Array.isArray(post.hashtags) && post.hashtags.length > 0 ? post.hashtags[0] : null;
  return {
    id: post._id,
    slug: post.slug,
    title: post.title,
    excerpt: post.excerpt ?? "",
    topic: firstTag ?? "Dragon Diaries",
    publishedDate: toIso(post.firstPublishedDate ?? post.lastPublishedDate),
    minutesToRead: typeof post.minutesToRead === "number" && post.minutesToRead > 0 ? post.minutesToRead : 1,
    coverImageUrl: resolveWixImageUrl(cover, 800, 600),
  };
}

// Raw live query. Returns an array when the Blog app is installed (possibly
// empty), or null when it is not installed / the query fails — the null vs.
// []-distinction is what lets the nav gate on "installed AND has posts".
async function fetchLivePosts(): Promise<BlogPostSummary[] | null> {
  try {
    const elevatedQuery = auth.elevate(posts.queryPosts);
    const { items } = await elevatedQuery().limit(100).find();
    return (items ?? [])
      .map(mapLivePost)
      .filter((p): p is BlogPostSummary => p !== null)
      .sort((a, b) => b.publishedDate.localeCompare(a.publishedDate));
  } catch (err) {
    console.error("[blog] queryPosts failed (app likely not installed):", err);
    return null;
  }
}

/** Posts for the /blog listing: live posts when present, curated fallback otherwise. */
export async function listBlogPosts(): Promise<BlogPostSummary[]> {
  if (listCache && Date.now() - listCache.at < BLOG_TTL_MS) return listCache.data;
  if (inflightList) return inflightList;
  inflightList = (async () => {
    try {
      const live = await fetchLivePosts();
      const data = live && live.length > 0 ? live : FALLBACK_SUMMARIES;
      listCache = { at: Date.now(), data };
      return data;
    } finally {
      inflightList = null;
    }
  })();
  return inflightList;
}

/** True only when the Blog app is installed AND has at least one published post. */
export async function blogHasLivePosts(): Promise<boolean> {
  const live = await fetchLivePosts();
  return (live?.length ?? 0) > 0;
}

/** Single post for /blog/[slug]: live post (with Ricos body) or curated fallback. */
export async function getBlogPostBySlug(slug: string): Promise<BlogPostDetail | null> {
  try {
    const elevatedGet = auth.elevate(posts.getPostBySlug);
    const { post } = await elevatedGet(slug, { fieldsets: [RICH_CONTENT_FIELD] });
    const summary = post ? mapLivePost(post) : null;
    if (summary) {
      return { ...summary, bodyHtml: renderRicos((post as any).richContent) };
    }
  } catch (err) {
    console.error(`[blog] getPostBySlug(${slug}) failed, trying fallback:`, err);
  }

  const seed = SEED_POSTS.find((p) => p.slug === slug);
  if (!seed) return null;
  return {
    ...fallbackSummary(seed),
    bodyHtml: blocksToHtml(seed.blocks),
  };
}

/** Slugs known at build time — the curated set, used for graceful 404 handling. */
export function knownFallbackSlugs(): string[] {
  return SEED_POSTS.map((p) => p.slug);
}
