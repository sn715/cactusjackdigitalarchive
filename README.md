# Art is Derivative

An infinite, zoomable graph of how creative work influences other creative work across music, fashion, architecture and tech. Nothing is made from nothing.

```bash
npm install
npm run dev        # http://localhost:5173
```

With no configuration it runs fully offline: a local demo backend in `localStorage`, seeded with 42 public nodes, 68 links and two journeys.

## What's here

| Area | Where |
| --- | --- |
| Force-directed canvas (react-force-graph-2d), zoom level of detail, hover fade, grid, journey route overlay | `src/components/GraphCanvas.tsx` |
| Minimap and zoom controls | `src/components/Minimap.tsx` |
| Side panel / mobile bottom sheet, history, arrow-key navigation | `src/components/SidePanel.tsx` |
| Category chips, year slider, link-type toggles | `src/components/Filters.tsx` |
| ⌘K search and path finder (shortest path, BFS) | `src/components/Search.tsx` |
| Add/edit node, add connection, suggest edit, review queue, sign-in, notifications | `src/components/Forms.tsx` |
| Journey menu, player and builder | `src/components/Journeys.tsx` |
| Onboarding, list view (screen readers), lightbox, right-click menu | `src/components/Extras.tsx` |
| State, visibility rules, review workflow | `src/lib/store.ts` |
| Local and Supabase backends behind one interface | `src/lib/backend.ts` |
| Seed data | `src/data/seed.ts` |

**Zoom levels:** below 0.6× nodes are category-colored dots with labels only on the biggest hubs; 0.6–1.8× shows square image thumbnails; above 1.8× thumbnails grow and show titles. Thumbnails load lazily, only for nodes on screen.

**URLs:** `#/node/<id>` opens the canvas on a node with its panel; `#/journey/<id>/<stop>` opens a journey at a stop.

**Keyboard:** ⌘K / Ctrl+K or `/` search · arrows move to the connected node in that direction · Shift+←/→ step through a journey · Esc closes things.

**Link direction** reads `source <type> target`, e.g. *Travis Scott — Founded → Cactus Jack*. The panel phrases incoming links from the node's side ("Founded by").

I added an eighth relationship type, **Created** (author → work), because none of the seven listed types could say "Ye made 808s & Heartbreak".

## Accounts and review (demo mode)

Sign in with any email or "Continue with Google". Both are simulated locally. New accounts are Contributors. The account menu has a **Demo role** switcher so you can become an Admin and work the review queue.

Flow: create a node (private, dashed outline, only you see it) → **Submit for public** (Pending, amber dashed outline) → an admin approves it, rejects it with a reason, or edits it before approving → the submitter gets a notification. Links and journeys follow the same rules. Links you add to your own node go into review along with it.

## Connecting Supabase

1. Create a project. In the SQL editor, run `supabase/schema.sql` (tables, row-level security, image bucket), then `supabase/seed.sql`.
   - Regenerate the seed after editing `seed.ts`: `npm run seed:sql > supabase/seed.sql`
2. Enable Email (magic link) and Google under Authentication → Providers. Add your site URL to the redirect allow-list.
3. Copy `.env.example` to `.env` and fill in `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
4. Make yourself an admin: `update public.users set role = 'admin' where email = 'you@…';`

Row-level security does the real enforcement: anyone can read public rows, owners can read and edit their own private or pending rows, and only admins can make anything public. Uploaded images are downscaled in the browser (max 1000px, plus a 256px square thumbnail), then stored in the `node-images` bucket.

## Swapping placeholder images

Seed nodes have `image: ''`, which renders a generated "sketchbook" placeholder (`src/lib/placeholder.ts`). To use a real image, set `image` (and optionally a square `thumb`) to a URL and update `alt`.

## Publishing as a claude.ai artifact

`npm run artifact` builds the whole app into one page, `artifact/art-is-derivative.html`. Set `VITE_SHARE_BASE` to the artifact's link so Share buttons copy it. An artifact only passes plain anchors through, so shared links use `#node.<id>` and `#journey.<id>.<stop>`. The app accepts both these and the `#/node/<id>` form.
