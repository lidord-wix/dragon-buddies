# Dragon Buddies

A Wix Managed Headless site (Astro + `@wix/sdk`) — a joyful, colorful online store selling "real", cute, friendly baby dragons as pets for kids. Design vibe: **Rainbow Pop** (candy-bright, playful, magical, kid-safe).

- **Live URL:** https://dragon-bud-c3420312-lidord.wix-site-host.com
- **Dashboard:** https://manage.wix.com/dashboard/68d385dc-b4a2-499a-a131-afc253aa16a9
- **siteId:** `68d385dc-b4a2-499a-a131-afc253aa16a9`
- **appId:** `eb1dab6b-09c6-45c4-a58e-b1aabcf4994b`

## What the site has

### Business solutions (Wix apps)
- **Wix Stores** (+ Wix eCommerce dependency) — product catalog, cart, and hosted checkout.
- **Wix Members** (`@wix/members`) — member login/logout + the `/account` member area (profile, owned dragons, order tracking). See **Member login** below.
- **Wix Gift Cards** — ships dormant; the `/gift-cards` page, nav link, and home teaser render only once the Gift Card app is enabled in the dashboard (Catalog → Gift Cards). No rebuild needed.
- **Wix Forms** — powers the `/contact` and `/feedback` pages. Two forms ("Contact Us", "Feedback") live in the Wix Forms app; submissions land in the dashboard (Forms → Submissions). Provisioned via `scripts/seed-forms.mjs` (idempotent). Pages resolve the form by **name** at request time (`src/utils/wix-forms.ts`) and degrade to a friendly notice if the app/form is missing. Requires the Wix Forms app installed.
- **Wix Blog** — powers the `/blog` "Dragon Diaries" section. The `/blog` list + `/blog/[slug]` detail pages query published posts live via `@wix/blog`; the nav/footer Blog link appears only once there are published posts. Falls back to a curated post set (`src/data/blog-posts.ts`) if the app is ever disabled. Posts are editable in the dashboard (or re-seed via the dev-only `/api/seed-blog` route — see below).

### Catalog (seeded via Wix Stores API — edit in the dashboard)
6 dragon products across 3 categories, each with a bespoke AI-generated image:
- **Fire Puffs** — Ember the Fire Puff ($89), Cinder the Fire Puff ($79)
- **Sky Dragons** — Bluebell the Sky Dragon ($95), Nimbus the Sky Dragon ($85)
- **Sparkle Dragons** — Twinkle the Sparkle Dragon ($99), Starlight the Sparkle Dragon ($105)

### CMS content (Wix Content Manager — edit in the dashboard)
- **About** collection — 1 item: the Dragon Buddies brand story.
- **FAQ** collection — 5 kid/parent Q&A items.

### Blog posts (Wix Blog — edit in the dashboard)
6 dragon-themed "Dragon Diaries" posts (welcome, care guides, feeding, choosing a buddy, playtime, home prep). Re-seed a fresh site by enabling Wix Blog, running `npm run dev`, and hitting `/api/seed-blog?secret=hatch-the-dragons` (dev-only; 404 in production).

### Pages
| Page | Route | Source |
|------|-------|--------|
| Home | `/` | CMS + featured dragon grid |
| About | `/about` | CMS (`About` collection) |
| FAQ | `/faq` | CMS (`FAQ` collection) |
| Contact | `/contact` | Wix Forms (`Contact Us` form) |
| Feedback | `/feedback` | Wix Forms (`Feedback` form) |
| Blog | `/blog` | Wix Blog |
| Blog Post | `/blog/[slug]` | Wix Blog |
| Events | `/events` | Wix Events |
| Products | `/products` | Wix Stores |
| Product Detail | `/products/[slug]` | Wix Stores |
| Category | `/category/[slug]` | Wix Stores |
| Cart | `/cart` | Wix eCommerce |
| Thank You | `/thank-you` | Wix eCommerce |
| Gift Cards | `/gift-cards` | Wix Gift Cards (dashboard-gated) |
| My Nest | `/account` | Wix Members + Wix eCommerce (login-gated) |
| My Orders | `/account/orders` | Wix eCommerce orders (login-gated) |
| Checkout | Hosted by Wix | Wix eCommerce |
| Login/logout | `/api/auth/{login,callback,logout,logout-callback}` | Auto-injected by `@wix/astro` |

## Member login
- **Auth is owned by `@wix/astro`.** The integration auto-injects `/api/auth/login`, `/api/auth/callback`, `/api/auth/logout`, `/api/auth/logout-callback` — do NOT hand-write these. Login redirects to Wix's hosted OAuth, the callback stores member tokens in a `wixSession` cookie, and every SSR request is authed as that member automatically (same contextual client the Stores/CMS calls already use).
- **`src/utils/member.ts`** — `isLoggedIn()` (cheap, local, network-free `loggedIn()` check; safe in the nav on every page) and `getCurrentMember()` (member-scoped `members.getCurrentMember()`, returns the caller's own profile or `null`).
- **`src/utils/member-orders.ts`** — a member's own orders + owned dragons. The eCom Orders API is store-admin scoped, so `searchOrders` runs via `auth.elevate(...)` (app permissions) HARD-FILTERED by `buyerInfo.memberId` from the verified session. Owned dragons = distinct `catalogReference.catalogItemId` from non-cancelled orders, hydrated back into live `productsV3` products (in this store `catalogItemId` === productsV3 `_id`).
- **Nav** shows "Log in" (→ OAuth) when signed out and "My Nest" (→ `/account`) when signed in; logout lives inside `/account`.
- **⚠️ Dashboard prerequisite:** for login to actually complete, the OAuth app's allowed redirect URLs (Settings → Headless → OAuth apps) must include each host's `/api/auth/callback` (e.g. the live host + `http://localhost:<port>/api/auth/callback` for local `wix dev`), and member signup/login must be enabled on the site.

## Design system
- Palette: hot pink `#FF4FA3`, sky blue `#45C2FF`, sunny yellow `#FFD23F` on soft cream `#FFFDF7`, deep-grape ink.
- Fonts: **Baloo 2** (headings) + **Nunito** (body).
- Tokens live in `DESIGN.md` → projected to `.wix/design-tokens.css`. `src/styles/global.css` + `src/styles/components-*.css` carry the component styles. Chunky rounded radii, playful shadows.
- Decorative dragon imagery: hero + story on the homepage; header art on products & content pages (`static.wixstatic.com`).

## Working on the project
```bash
cd dragon-buddies
npm run dev       # local preview (wix dev)
npm run build     # production build (wix build)
npm run release   # publish live (wix release)
```
- All Wix API calls authenticate via `npx @wix/cli@latest token --site "$siteId"`.
- Pages query the live Wix SDK at request time; `.wix/seeded.json` holds seeded entity IDs for slug/getStaticPaths resolution only — do not import it into route files.
- Product info, prices, About/FAQ content, and orders are all editable from the Wix dashboard.
