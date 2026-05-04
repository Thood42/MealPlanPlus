# MealPlan+

A full-stack web application for planning weekly meals and maintaining a personal recipe knowledge base. Save recipes by pasting links (auto-scraped), organize them with tags, drag-and-drop them onto a weekly calendar, and generate aggregated shopping lists automatically.

## Quick Start

```bash
# 1. Generate local TLS certificates (first time only)
scripts\generate-certs.bat

# 2. Start everything (builds image on first run)
docker compose up --build -d

# Access points:
#   App (HTTPS) → https://localhost
#   App (HTTP)  → http://localhost  (redirects to HTTPS)
#   App (direct)→ http://localhost:3000
#   pgAdmin     → http://localhost:5050
```

> **Browser security warning:** Your browser will show a certificate warning because the cert is self-signed. Click **Advanced → Proceed** to continue. To silence this permanently, trust the cert — see [Trusting the Certificate](#trusting-the-certificate) below.

### Access Points

| Service  | URL                      | Credentials                                |
|----------|--------------------------|--------------------------------------------|
| App      | https://localhost         | —                                          |
| App (dev)| http://localhost:3000     | —                                          |
| pgAdmin  | http://localhost:5050     | `admin@mealplanplus.dev` / `admin`         |
| Postgres | `localhost:5432`          | user: `mealplan` / pass: `mealplan` / db: `mealplanplus` |

### Trusting the Certificate

To permanently trust the self-signed certificate on Windows:
1. Double-click `certs\server.crt`
2. Click **Install Certificate**
3. Select **Local Machine** → **Next**
4. Select **Place all certificates in the following store** → **Trusted Root Certification Authorities**
5. Finish — restart your browser

---

## Regenerating Certificates

```bash
# Windows (requires OpenSSL from Git for Windows)
scripts\generate-certs.bat

# Linux / macOS / WSL
bash scripts/generate-certs.sh
```

Certificates are valid for 365 days and stored in `certs/` (excluded from Git and Docker builds).

---

## Technology Stack

| Layer       | Technology                  | Purpose                                     |
|-------------|-----------------------------|--------------------------------------------|
| Frontend    | Next.js 14 (App Router)     | Full-stack React framework with SSR         |
| Language    | TypeScript                  | Type safety across full stack               |
| Styling     | Tailwind CSS + shadcn/ui    | Design system with Radix UI primitives      |
| DnD         | dnd-kit                     | Drag-and-drop for meal calendar             |
| State       | Zustand                     | Lightweight global state management         |
| Dates       | date-fns                    | Date manipulation for calendar              |
| ORM         | Prisma                      | Type-safe database access with migrations   |
| Database    | PostgreSQL 16               | Production-grade RDBMS                      |
| Scraping    | Cheerio + JSON-LD           | Recipe extraction from URLs                 |
| Ingredients | Custom parser + fraction.js | Ingredient parsing and fraction display     |
| HTTPS       | Nginx + self-signed TLS     | HTTPS reverse proxy with HMR WebSocket support |
| Infra       | Docker Compose              | Single-command orchestration                |

---

## Project Structure

```
MealPlanPlus/
├── app/                          # Next.js App Router pages & API
│   ├── layout.tsx                # Root layout (dark mode, sidebar, ToastProvider)
│   ├── page.tsx                  # Dashboard (stats, quick-add, recent recipes)
│   ├── globals.css               # Design system tokens, Tailwind layers
│   ├── api/
│   │   ├── scrape/route.ts       # POST — URL scraper endpoint
│   │   ├── recipes/
│   │   │   ├── route.ts          # GET, POST, DELETE — Recipe CRUD
│   │   │   └── [id]/route.ts     # GET (by ID), PUT (update)
│   │   └── meal-slots/route.ts   # GET, POST, DELETE — MealSlot CRUD
│   ├── recipes/
│   │   ├── page.tsx              # Recipe knowledge base (grid/list, search, tags)
│   │   ├── new/page.tsx          # Manual recipe creation form
│   │   └── [id]/
│   │       ├── page.tsx          # Recipe detail view (edit/duplicate/delete)
│   │       └── edit/page.tsx     # Recipe edit form
│   ├── plan/
│   │   ├── page.tsx              # Weekly meal planner (drag-and-drop)
│   │   └── shopping-list/page.tsx # Aggregated shopping list
│   └── settings/page.tsx        # Theme toggle and app info
├── components/
│   ├── Sidebar.tsx               # Navigation sidebar
│   ├── ui/
│   │   ├── button.tsx, card.tsx, input.tsx
│   │   ├── badge.tsx, dialog.tsx, skeleton.tsx
│   │   └── toast.tsx             # Toast notification system
│   ├── recipes/
│   │   ├── RecipeCard.tsx        # Recipe card (grid + list + edit button)
│   │   ├── QuickAddBar.tsx       # Paste URL → scrape → preview → save
│   │   └── RecipeSearch.tsx      # Search bar + tag filter chips
│   └── calendar/
│       └── WeeklyCalendar.tsx    # 7-day grid with droppable slots + draggable recipes
├── lib/
│   ├── db.ts                     # Prisma client singleton
│   ├── utils.ts                  # cn(), date helpers, meal type constants
│   ├── scraper.ts                # JSON-LD + OG + heuristic recipe scraper
│   └── ingredient-parser.ts      # Ingredient parsing, fraction display, per-portion math
├── store/
│   ├── useRecipeStore.ts         # Zustand store for recipe state
│   └── useCalendarStore.ts       # Zustand store for calendar state
├── prisma/
│   ├── schema.prisma             # Data model definitions
│   └── migrations/               # Database migration files
├── nginx/
│   └── nginx.conf                # HTTPS reverse proxy + HTTP→HTTPS redirect
├── certs/                        # TLS certificates (git-ignored, generated locally)
│   ├── server.crt                # Self-signed certificate
│   └── server.key                # Private key
├── scripts/
│   ├── generate-certs.bat        # Windows cert generation script
│   ├── generate-certs.sh         # Linux/macOS cert generation script
│   └── seed.mjs                  # Test data seed script
├── docker-compose.yml            # nginx + App + PostgreSQL + pgAdmin
├── Dockerfile                    # Node 20 Alpine container
├── package.json                  # Dependencies and scripts
├── tailwind.config.ts            # Design tokens and animations
├── tsconfig.json                 # TypeScript compiler config
├── .env.example                  # Environment template
└── PLAN.md                       # Original project plan
```

---

## Architecture

### Docker Compose Network

```
Browser (HTTPS :443 / HTTP :80)
        │
        ▼
┌──────────────────┐
│  nginx:alpine    │  TLS termination + HTTP→HTTPS redirect
│  :80, :443       │  WebSocket proxy for Next.js HMR
└────────┬─────────┘
         │ http://app:3000
         ▼
┌──────────────────┐     ┌──────────────────────┐
│  Next.js 14      │────▶│  PostgreSQL 16        │
│  :3000           │     │  :5432               │
└──────────────────┘     └──────────┬───────────┘
                                    │
                             ┌──────▼──────┐
                             │  pgdata     │
                             │  (volume)   │
                             └─────────────┘
```

### Data Model

| Model      | Purpose                              | Key Fields                                        |
|------------|--------------------------------------|--------------------------------------------------|
| Recipe     | Recipe entries                       | title, sourceUrl, imageUrl, servingsCount         |
| Ingredient | Parsed ingredient with portions      | rawText, name, quantityTotal, quantityPortion, unit |
| MealSlot   | Calendar slot assignment             | date, mealType, recipeId (unique on date+mealType) |
| Tag        | Recipe categorization                | name (unique)                                     |

### API Routes

| Route                | Method | Purpose                                    |
|----------------------|--------|--------------------------------------------|
| `/api/scrape`        | POST   | Scrape recipe data from a URL              |
| `/api/recipes`       | GET    | List recipes (search, tag filter)          |
| `/api/recipes`       | POST   | Create recipe with ingredients/tags        |
| `/api/recipes`       | DELETE | Delete recipe by `?id=`                   |
| `/api/recipes/[id]`  | GET    | Get single recipe by ID                    |
| `/api/recipes/[id]`  | PUT    | Update recipe (title, ingredients, tags)   |
| `/api/meal-slots`    | GET    | List slots by `?start=&end=`              |
| `/api/meal-slots`    | POST   | Create/upsert meal slot                    |
| `/api/meal-slots`    | DELETE | Delete meal slot by `?id=`                |

---

## Key Features

### Recipe URL Scraping
The scraper (`lib/scraper.ts`) uses a tiered strategy:
1. **JSON-LD** (primary) — Parses `<script type="application/ld+json">` blocks for Schema.org `Recipe` objects
2. **Open Graph** (fallback) — Extracts `og:title` and `og:image` meta tags
3. **Heuristic selectors** — Tries common ingredient CSS selectors (`.wprm-recipe-ingredient`, `[itemprop=recipeIngredient]`)

### Recipe Editing
Each recipe supports full in-place editing:
- **Edit page** (`/recipes/[id]/edit`) — modify title, description, servings, image, ingredients, and tags
- **Duplicate** — one-click copy of any recipe as a starting point for a variation
- **Delete** — confirmation dialog prevents accidental deletion
- **Edit buttons** — accessible from both the recipe card (grid/list) and the detail view

### Ingredient Parsing
The parser (`lib/ingredient-parser.ts`) handles:
- Unicode fractions (½, ⅓, ¼, etc.)
- Slash fractions (1/2, 2/3, 1/4) — correctly parsed as numerator÷denominator
- Mixed numbers (2½, 2 1/2)
- Unit normalization (tablespoons → tbsp, ounces → oz)
- Per-portion scaling (divides by servingsCount)
- Fraction display via `fraction.js`

### Toast Notifications
A lightweight toast system (`components/ui/toast.tsx`) provides feedback for:
- Recipe saved / imported successfully
- Recipe updated / deleted
- Scraping or save errors
- Toasts auto-dismiss after 4 seconds with a slide-in animation

### Drag-and-Drop Calendar
- Built with `@dnd-kit/core`
- Recipes draggable from a sidebar panel
- Calendar has droppable slots for each day × meal type
- Slots use upsert (replacing existing meal in same slot)
- Optimistic UI updates via Zustand store

### Shopping List Generator
- Aggregates `quantityPortion` from all meal slots in a week
- Deduplicates by ingredient name + unit
- Interactive checkable list with copy-to-clipboard and print
- Week navigation (prev/next)

### HTTPS
- Nginx reverse proxy handles TLS termination
- HTTP on port 80 redirects to HTTPS on port 443
- WebSocket proxying ensures Next.js hot-module reloading works over HTTPS
- Security headers: `HSTS`, `X-Frame-Options`, `X-Content-Type-Options`, `X-XSS-Protection`

---

## Design System

The app uses a dark-first design with CSS custom properties:
- **Primary**: Emerald/teal green (`hsl(160, 84%, 45%)`)
- **Background**: Deep navy (`hsl(224, 30%, 8%)`)
- **Cards**: Glassmorphism with `backdrop-blur-md`
- **Typography**: Inter (Google Fonts)
- **Animations**: fade-in, scale-in, slide-in-right, shimmer loading
- **Theme**: Toggleable dark/light via `.dark` class on `<html>`

---

---

## Database Backups

The application includes an automated backup mechanism that creates daily snapshots of the PostgreSQL database.

### Automated Backups
- **Schedule**: Daily at midnight.
- **Retention**: 7 days of backups are kept.
- **Storage**: Backups are stored in the `./backups` directory as compressed `.sql.gz` files.

### Manual Backup
To trigger an immediate backup:
- **Windows**: `scripts\backup-db.ps1`
- **Linux/macOS**: `bash scripts/backup-db.sh`

### Restoring from a Backup
To restore the database from a snapshot (Warning: This will overwrite current data):
- **Windows**: `scripts\restore-db.ps1 <filename.sql.gz>`
- **Linux/macOS**: `bash scripts/restore-db.sh <filename.sql.gz>`

---

## Development Notes

- **No local Node.js required** — everything runs inside Docker
- **Live reload** — source is mounted as a volume, Next.js dev server picks up changes automatically
- **Prisma migrations** — run `docker compose exec app npx prisma migrate dev` after schema changes
- **Database inspection** — use pgAdmin at http://localhost:5050 or connect directly to localhost:5432
- **Certificates** expire after 365 days — regenerate with `scripts\generate-certs.bat` and restart nginx
