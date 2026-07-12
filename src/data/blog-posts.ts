/**
 * Canonical Dragon Buddies blog content — the single source of truth shared by
 * two runtimes:
 *
 *   1. The SSR fallback (`src/utils/blog.ts`) renders these posts as HTML when
 *      the Wix Blog app is not yet installed, so /blog is never blank and can be
 *      previewed before the app is enabled in the dashboard.
 *   2. The dev-only seeder (`src/pages/api/seed-blog.ts`) converts each post's
 *      blocks into Ricos rich content and publishes it as a real Wix Blog post
 *      once the app IS installed.
 *
 * Keep posts text-only (paragraphs / H2 sections / bulleted lists) so both the
 * lightweight `renderRicos` walker and the generated Ricos document render them
 * identically. See `src/utils/ricos.ts` for the supported node set.
 */

export type BlogBlock =
  | { type: "p"; text: string }
  | { type: "h2"; text: string }
  | { type: "ul"; items: string[] };

export interface SeedPost {
  /** Stable URL slug — also used by the seeder to avoid creating duplicates. */
  slug: string;
  title: string;
  /** One-to-two sentence teaser shown on cards and used as the post excerpt. */
  excerpt: string;
  /** Short badge shown on cards (Dragon Buddies editorial section, not Wix taxonomy). */
  topic: string;
  /** ISO date used only by the fallback so cards show a plausible date pre-seed. */
  publishedDate: string;
  blocks: BlogBlock[];
}

export const SEED_POSTS: SeedPost[] = [
  {
    slug: "welcome-to-the-dragon-buddies-blog",
    title: "Welcome to the Dragon Buddies Blog!",
    excerpt:
      "Pull up a cozy cushion — this is your new home for dragon care tips, hatchling news, and rainbow-bright adventures with your buddy.",
    topic: "News",
    publishedDate: "2026-06-02",
    blocks: [
      {
        type: "p",
        text: "Welcome, dragon keepers! We are absolutely over the moon (and halfway to the clouds) to open the doors to the Dragon Buddies Blog. This is the sparkly little corner of the internet where we share everything we know about raising a happy, healthy, endlessly cuddly baby dragon.",
      },
      { type: "h2", text: "What you'll find here" },
      {
        type: "p",
        text: "Whether you have already welcomed a buddy home or you are still dreaming about your first hatchling, we have got something for you. Expect friendly, kid-safe guides written for young dragon keepers and their grown-ups alike.",
      },
      {
        type: "ul",
        items: [
          "Care guides — feeding, sleeping, grooming, and snuggle science.",
          "Buddy spotlights — meet the Fire Puffs, Sky Dragons, and Sparkle Dragons.",
          "Playtime ideas — rainbow-bright games your dragon will adore.",
          "Hatchling news — the latest clutches and magical happenings.",
        ],
      },
      { type: "h2", text: "Come fly with us" },
      {
        type: "p",
        text: "Every dragon at Dragon Buddies is hand-raised with heaps of love, and this blog is our way of passing that love along to you. So grab your keeper's notebook, keep your marshmallows handy, and let's make some magic together!",
      },
    ],
  },
  {
    slug: "how-to-care-for-your-new-baby-dragon",
    title: "How to Care for Your New Baby Dragon",
    excerpt:
      "Your buddy has hatched — now what? A gentle first-week guide to help your little dragon feel safe, snug, and right at home.",
    topic: "Care Guides",
    publishedDate: "2026-06-09",
    blocks: [
      {
        type: "p",
        text: "Bringing home a baby dragon is one of the most magical days a family can have. Those first few days set the tone for a lifetime of friendship, so let's make them warm, calm, and full of gentle cuddles.",
      },
      { type: "h2", text: "Make a cozy nest" },
      {
        type: "p",
        text: "Baby dragons love a soft, snug spot to call their own. A basket lined with fleece blankets in a quiet, draft-free corner works beautifully. Keep it away from loud noises for the first week while your buddy settles in.",
      },
      { type: "h2", text: "Daily care checklist" },
      {
        type: "ul",
        items: [
          "Fresh water in a shallow, tip-proof bowl every morning.",
          "Three small meals of dragon-safe snacks (more on food soon!).",
          "Ten minutes of gentle, quiet cuddle time to build trust.",
          "A warm, cozy sleep spot away from drafts.",
        ],
      },
      { type: "h2", text: "Go slow and gentle" },
      {
        type: "p",
        text: "Let your dragon come to you. Speak softly, move slowly, and let little keepers take turns being calm and kind. Within a week or two, your buddy will be following you around the house, wings all a-flutter with excitement.",
      },
    ],
  },
  {
    slug: "what-do-baby-dragons-eat",
    title: "What Do Baby Dragons Eat?",
    excerpt:
      "Spoiler: it's not knights! A friendly, kid-safe guide to what goes in your little dragon's tummy — and what to keep out of reach.",
    topic: "Care Guides",
    publishedDate: "2026-06-16",
    blocks: [
      {
        type: "p",
        text: "One of the very first questions every new keeper asks is: what on earth do I feed a baby dragon? Good news — Dragon Buddies dragons are gentle, friendly, and have a sweet tooth for simple, wholesome treats.",
      },
      { type: "h2", text: "Buddy-approved snacks" },
      {
        type: "ul",
        items: [
          "Toasted oat clusters — their all-time favorite crunchy treat.",
          "Sun-warmed berries, especially strawberries and blueberries.",
          "A little drizzle of honey for special occasions.",
          "Plenty of fresh, cool water throughout the day.",
        ],
      },
      { type: "h2", text: "Foods to keep out of reach" },
      {
        type: "p",
        text: "Just like puppies and kittens, baby dragons have foods that are best avoided. Skip anything spicy (it makes their sneezes extra sparky!), and keep chocolate and salty snacks well out of wing's reach.",
      },
      { type: "h2", text: "A happy tummy, a happy dragon" },
      {
        type: "p",
        text: "Feed your buddy three small meals a day and you'll have a purring, glowing dragon in no time. And remember — the best treat of all is a little quality time with their favorite keeper.",
      },
    ],
  },
  {
    slug: "which-dragon-buddy-is-right-for-you",
    title: "Fire Puff, Sky Dragon, or Sparkle Dragon: Which Buddy Is Right for You?",
    excerpt:
      "Every baby dragon has its own big personality. Here's a friendly guide to help your family find your perfect magical match.",
    topic: "Choosing Your Buddy",
    publishedDate: "2026-06-23",
    blocks: [
      {
        type: "p",
        text: "Choosing your very first Dragon Buddy is a joyful, giggly, heart-fluttering decision. Each of our three dragon families has its own sparkle, so let's find the buddy that fits your home best.",
      },
      { type: "h2", text: "Fire Puffs — the cozy cuddlers" },
      {
        type: "p",
        text: "Warm, snuggly, and always toasty, Fire Puffs love blanket forts and quiet afternoons. If your family enjoys cozy nights in, a Fire Puff like Ember or Cinder will be your perfect little hot-water-bottle-with-wings.",
      },
      { type: "h2", text: "Sky Dragons — the playful adventurers" },
      {
        type: "p",
        text: "Bright, breezy, and full of zoom, Sky Dragons adore gardens, gentle flights, and games of chase. Bluebell and Nimbus are ideal for active families with room to run and play.",
      },
      { type: "h2", text: "Sparkle Dragons — the magical dreamers" },
      {
        type: "p",
        text: "Gentle, glittery, and a little bit dazzling, Sparkle Dragons love storytime, music, and twinkly lights. Twinkle and Starlight are wonderful buddies for imaginative, dreamy young keepers.",
      },
      { type: "h2", text: "Still not sure?" },
      {
        type: "p",
        text: "That's okay! Every dragon is friendly, kid-safe, and raised to adore children. When in doubt, pick the little face that makes your heart go whoosh — that's almost always the right one.",
      },
    ],
  },
  {
    slug: "rainbow-bright-games-to-play-with-your-dragon",
    title: "5 Rainbow-Bright Games to Play With Your Dragon",
    excerpt:
      "Wiggly, giggly, and full of sparkle — five easy games that keep your buddy happy and your whole family laughing.",
    topic: "Fun & Play",
    publishedDate: "2026-06-30",
    blocks: [
      {
        type: "p",
        text: "A happy dragon is a playful dragon! Baby dragons have loads of energy and love nothing more than a good game with their favorite keepers. Here are five of our favorites — no special gear required.",
      },
      { type: "h2", text: "The games" },
      {
        type: "ul",
        items: [
          "Feather Chase — dangle a soft feather and watch those little wings flutter.",
          "Hide the Snack — tuck an oat cluster under a cup for a sniffly treasure hunt.",
          "Bubble Boop — blow gentle bubbles for your dragon to boop and pop.",
          "Cushion Mountain — build a pillow hill for your buddy to clamber and roll.",
          "Storytime Snuggle — the calm one; read aloud while your dragon dozes on your lap.",
        ],
      },
      { type: "h2", text: "Playtime tips" },
      {
        type: "p",
        text: "Keep games short and sweet — about ten minutes at a time — so your buddy doesn't get overtired. Always end with a cuddle and a sip of water. Happy playing, keepers!",
      },
    ],
  },
  {
    slug: "preparing-your-home-for-a-dragon-buddy",
    title: "Getting Ready: Preparing Your Home for a Dragon Buddy",
    excerpt:
      "A little prep goes a long way. Here's your friendly checklist for making your home safe, snug, and dragon-ready before the big day.",
    topic: "Care Guides",
    publishedDate: "2026-07-07",
    blocks: [
      {
        type: "p",
        text: "The countdown is on! Before your baby dragon flutters through the door, a bit of gentle preparation will help your buddy feel right at home from the very first minute.",
      },
      { type: "h2", text: "Your dragon-ready checklist" },
      {
        type: "ul",
        items: [
          "A cozy nest basket with soft, washable blankets.",
          "A shallow, tip-proof water bowl and a small food dish.",
          "A stash of buddy-approved snacks (hello, oat clusters!).",
          "A quiet, draft-free corner away from busy foot traffic.",
          "A soft toy or two for gentle daytime play.",
        ],
      },
      { type: "h2", text: "Make the space calm" },
      {
        type: "p",
        text: "Baby dragons are curious but sensitive. For the first few days, keep the volume low and the lights soft. Let your buddy explore one room at a time so the big new world doesn't feel too big all at once.",
      },
      { type: "h2", text: "Get the whole family involved" },
      {
        type: "p",
        text: "Give every little keeper a gentle job — filling the water bowl, choosing the coziest blanket, or picking the perfect nest spot. Sharing the care from day one turns a new dragon into a true family buddy.",
      },
    ],
  },
];

/** Rough reading time in minutes from a post's blocks (~200 words/min, min 1). */
export function estimateMinutesToRead(blocks: BlogBlock[]): number {
  const words = blocks.reduce((sum, block) => {
    if (block.type === "ul") return sum + block.items.join(" ").split(/\s+/).length;
    return sum + block.text.split(/\s+/).length;
  }, 0);
  return Math.max(1, Math.round(words / 200));
}

/** Render blocks to the same HTML shape `renderRicos` produces, for the fallback path. */
export function blocksToHtml(blocks: BlogBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "h2":
          return `<h2>${escapeHtml(block.text)}</h2>`;
        case "ul":
          return `<ul>${block.items.map((i) => `<li>${escapeHtml(i)}</li>`).join("")}</ul>`;
        default:
          return `<p>${escapeHtml(block.text)}</p>`;
      }
    })
    .join("");
}

/**
 * Convert blocks into a Ricos DocumentContent tree for the Wix Blog seeder.
 * Node shapes mirror what the Wix rich-text editor produces and what
 * `renderRicos` consumes: PARAGRAPH / HEADING / BULLETED_LIST / LIST_ITEM / TEXT.
 */
export function blocksToRicos(blocks: BlogBlock[]): { nodes: RicosNode[] } {
  let counter = 0;
  const nextId = () => `n${counter++}`;

  const textNode = (text: string): RicosNode => ({
    type: "TEXT",
    id: "",
    nodes: [],
    textData: { text, decorations: [] },
  });

  const paragraph = (text: string): RicosNode => ({
    type: "PARAGRAPH",
    id: nextId(),
    nodes: [textNode(text)],
    paragraphData: {},
  });

  const heading = (text: string): RicosNode => ({
    type: "HEADING",
    id: nextId(),
    nodes: [textNode(text)],
    headingData: { level: 2 },
  });

  const bulletedList = (items: string[]): RicosNode => ({
    type: "BULLETED_LIST",
    id: nextId(),
    nodes: items.map((item) => ({
      type: "LIST_ITEM",
      id: nextId(),
      nodes: [paragraph(item)],
    })),
    bulletedListData: {},
  });

  const nodes = blocks.map((block) => {
    switch (block.type) {
      case "h2":
        return heading(block.text);
      case "ul":
        return bulletedList(block.items);
      default:
        return paragraph(block.text);
    }
  });

  return { nodes };
}

interface RicosNode {
  type: string;
  id: string;
  nodes: RicosNode[];
  textData?: { text: string; decorations: unknown[] };
  headingData?: { level: number };
  paragraphData?: Record<string, unknown>;
  bulletedListData?: Record<string, unknown>;
}

function escapeHtml(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
