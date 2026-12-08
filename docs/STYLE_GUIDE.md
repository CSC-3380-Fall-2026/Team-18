# ShopFlow Style Guide : Team 18

This guide keeps ShopFlow's design and code consistent across the team.

## Design Standards

ShopFlow uses a "neon console" look inspired by game console menus. All colors, fonts, and animations are defined once in `src/index.css` and used through Tailwind classes (for example `bg-surface`, `text-lsu-gold`, `font-display`).

### Colors
| Name | Hex | Used for |
|---|---|---|
| bg | `#02040d` | Page background |
| surface | `#0a1024` | Panels, cards, inputs |
| neon | `#2f6bff` | Primary blue, active tab strip, glows |
| glow | `#38d6ff` | Highlights, focused tiles, section labels |
| lsu-gold | `#fdd023` | Prices, badges, alerts |
| verified | `#00ad97` | "Verified LSU" badge, success messages |
| ink | `#eef3ff` | Main text |
| muted | `#7f8bb0` | Secondary text, hints |

Each seasonal tag has its own accent color (set in `tagAccents` in `src/data/sampleListings.ts`). The background glow changes to the focused item's tag color.

### Fonts
- **Exo 2** (`font-display`) – headings, labels, buttons, prices
- **Inter** (`font-sans`) – body text

### UI rules
- Use the shared components in `src/components/ui/` (`Button`, `Panel`, `Tag`, `Tile`) instead of restyling from scratch.
- Section labels are small, uppercase, widely spaced, and `text-glow`.
- Prices are always `text-lsu-gold`.
- Every list has an empty state (for example "Nothing saved yet.") and a loading state.
- Looping animations must turn off under `prefers-reduced-motion`.

## Code Standards

### Language and tools
- **TypeScript** for all code (`.ts` / `.tsx`), with no `any` types.
- **ESLint** must pass with no errors before opening a pull request: `npm run lint`.
- The project must build before merging: `npm run build`.

### Naming
| What | Style | Example |
|---|---|---|
| React components and their files | PascalCase | `ChatPanel.tsx`, `WishlistPage` |
| Functions and variables | camelCase | `fetchListings`, `savedIds` |
| Event handlers inside a component | `handle` + action | `handleAddAlert`, `handleTagClick` |
| Callback props passed to a component | `on` + action | `onPosted`, `onToggleSave` |
| Types | PascalCase | `Listing`, `WishlistAlert` |
| Database tables and columns | snake_case | `saved_listings`, `created_at` |

### Folder structure
- `src/components/` – page-level components (Explore pieces, Map, Messages, Wishlist, Sell, Login)
- `src/components/ui/` – small reusable building blocks
- `src/lib/` – all Supabase calls (listings, messages, wishlist); components call these instead of querying Supabase directly
- `src/data/` – shared constants (campus zones, seasonal tags, types)
- `docs/` – designs and this style guide

### Data and security
- All data rules are enforced in Supabase with Row Level Security, not only in the UI.
- Never commit `.env.local` (it is in `.gitignore`). Only the public **publishable** key goes in the app; the secret key is never used in front-end code.

## Git Workflow

1. Create a branch off **`dev`** for every task:
   - `feat/<name>` for new features, `fix/<name>` for bug fixes, `docs/<name>` for documentation.
2. Write commit messages that explain what changed, starting with a type:
   - `feat: add wishlist alerts`, `fix: map buttons cut off`, `docs: add README setup steps`
3. Open a pull request **into `dev`** with a description of what changed and how it was tested.
4. After testing on `dev`, `dev` is merged into **`main`**. `main` must always run without errors.
5. Do not delete branches after merging.
