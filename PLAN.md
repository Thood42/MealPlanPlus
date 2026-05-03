# MealPlanPlus — Project Plan

## Overview

A web application for planning weekly meals and maintaining a personal recipe knowledge base.
Users can save recipes by pasting links, organize them, and drag-and-drop them onto a weekly
calendar view to plan meals. The entire stack runs locally via **Docker Compose** with a single
command: `docker compose up`.

---

## Core Features

| Feature | Description |
|---|---|
| **Recipe Knowledge Base** | Save, tag, search, and browse recipes sourced from URLs or manual entry |
| **URL Scraping / Metadata** | Paste a recipe link → auto-fetch title, image, description, and yield |
| **Ingredient Extraction** | Parse structured ingredient lists from any recipe URL automatically |
| **Single-Portion Scaling** | Divide all ingredient quantities by the recipe's serving count to produce 1-portion amounts |
| **Weekly Meal Calendar** | 7-day grid (breakfast/lunch/dinner slots) to schedule meals |
| **Drag & Drop Planning** | Drag a recipe from the knowledge base onto a calendar slot |
| **Nutrition Summary** | Optional per-day macro/calorie estimates |
| **Shopping List Generator** | Aggregate per-portion ingredients from a week's meal plan into a printable list |

---

## Technology Stack

### Frontend

| Technology | Rationale |
|---|---|
| **Next.js 14 (App Router)** | Full-stack React framework; supports client/server components, SSR, and API routes in one project |
| **TypeScript** | Type safety across the full stack |
| **Tailwind CSS** | Rapid, utility-first styling with a design system |
| **shadcn/ui** | Pre-built, accessible component library built on Radix UI |
| **dnd-kit** | Modern, lightweight drag-and-drop for the meal calendar |
| **Zustand** | Lightweight global state for the calendar and recipe store |
| **date-fns** | Date manipulation for the weekly calendar navigation |

### Backend / API

| Technology | Rationale |
|---|---|
| **Next.js API Routes** | Co-located server routes — no need for a separate backend server |
| **Prisma ORM** | Type-safe database access with schema migrations |
| **PostgreSQL** | Production-grade database; runs as a Docker service alongside the app |

### Data & Scraping

| Technology | Rationale |
|---|---|
| **JSON-LD / Schema.org Recipe** | Primary extraction target — most recipe sites (AllRecipes, BBC, NYT Cooking) embed structured `Recipe` objects with `recipeIngredient` and `recipeYield` fields |
| **Open Graph tags** | Fallback for title and image when no JSON-LD is present |
| **Cheerio** | Server-side HTML parsing to locate and extract `<script type="application/ld+json">` blocks |
| **`parse-ingredient`** | npm library that turns a raw string like `"2½ cups plain flour"` into `{ quantity: 2.5, unit: 'cups', name: 'flour' }` — enables per-portion maths |
| **`fraction.js`** | Converts decimal portion quantities back into human-readable fractions (e.g. `0.333` → `⅓`) |

### Infrastructure & Hosting

| Technology | Rationale |
|---|---|
| **Docker** | Containerises the Next.js app for consistent local and production environments |
| **Docker Compose** | Orchestrates the app + database + optional DB admin UI with a single command |
| **PostgreSQL (Docker service)** | Persistent local database; data volume survives container restarts |
| **pgAdmin (optional service)** | Browser-based database admin UI for inspecting data during development |

### Dev & Tooling

| Tool | Purpose |
|---|---|
| **ESLint + Prettier** | Code quality and formatting |
| **Husky + lint-staged** | Pre-commit hooks |
| **Vitest** | Unit and integration tests |

---

## Docker Compose Architecture

```
┌─────────────────────────────────────────────────┐
│  Docker Compose Network: mealplan_network        │
│                                                  │
│  ┌──────────────┐     ┌──────────────────────┐  │
│  │  app         │────▶│  db                  │  │
│  │  Next.js 14  │     │  PostgreSQL 16        │  │
│  │  :3000       │     │  :5432               │  │
│  └──────────────┘     └──────────────────────┘  │
│                               │                  │
│                        ┌──────▼──────┐           │
│                        │  pgdata     │           │
│                        │  (volume)   │           │
│                        └─────────────┘           │
└─────────────────────────────────────────────────┘
```

### `docker-compose.yml`

```yaml
version: "3.9"

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile
    container_name: mealplanplus_app
    ports:
      - "3000:3000"
    environment:
      DATABASE_URL: postgresql://mealplan:mealplan@db:5432/mealplanplus
      NODE_ENV: development
    volumes:
      - .:/app                  # live-reload in dev mode
      - /app/node_modules       # isolate node_modules from host
      - /app/.next              # isolate build cache
    depends_on:
      db:
        condition: service_healthy
    command: npm run dev

  db:
    image: postgres:16-alpine
    container_name: mealplanplus_db
    restart: unless-stopped
    environment:
      POSTGRES_USER: mealplan
      POSTGRES_PASSWORD: mealplan
      POSTGRES_DB: mealplanplus
    ports:
      - "5432:5432"             # expose for local DB tools (e.g. TablePlus)
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U mealplan -d mealplanplus"]
      interval: 5s
      timeout: 5s
      retries: 5

  pgadmin:                      # optional — remove if not needed
    image: dpage/pgadmin4
    container_name: mealplanplus_pgadmin
    restart: unless-stopped
    environment:
      PGADMIN_DEFAULT_EMAIL: admin@mealplan.local
      PGADMIN_DEFAULT_PASSWORD: admin
    ports:
      - "5050:80"               # access at http://localhost:5050
    depends_on:
      - db

volumes:
  pgdata:
```

### `Dockerfile`

```dockerfile
FROM node:20-alpine AS base
WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm ci

# Copy source
COPY . .

# Generate Prisma client
RUN npx prisma generate

EXPOSE 3000
CMD ["npm", "run", "dev"]
```

### Quick Start Commands

```bash
# Start everything (first time — builds the image)
docker compose up --build

# Start in background
docker compose up -d

# Run Prisma migrations inside the running container
docker compose exec app npx prisma migrate dev

# View app logs
docker compose logs -f app

# Stop everything
docker compose down

# Stop and remove the database volume (full reset)
docker compose down -v
```

---

## Data Model

```prisma
model Recipe {
  id            String       @id @default(cuid())
  title         String
  sourceUrl     String?
  description   String?
  imageUrl      String?
  servingsRaw   String?      // e.g. "Serves 4"
  servingsCount Int?
  tags          Tag[]
  ingredients   Ingredient[]
  mealSlots     MealSlot[]
  notes         String?
  createdAt     DateTime     @default(now())
}

model Ingredient {
  id              String  @id @default(cuid())
  recipeId        String
  recipe          Recipe  @relation(fields: [recipeId], references: [id])
  rawText         String  // "2½ cups plain flour"
  name            String  // "plain flour"
  quantityTotal   Float?  // 2.5  (full recipe)
  quantityPortion Float?  // 0.625 (per serving)
  unit            String? // "cups"
  notes           String? // "sifted"
}

model MealSlot {
  id       String   @id @default(cuid())
  date     DateTime
  mealType MealType
  recipeId String
  recipe   Recipe   @relation(fields: [recipeId], references: [id])
}

model Tag {
  id      String   @id @default(cuid())
  name    String   @unique
  recipes Recipe[]
}

enum MealType {
  BREAKFAST
  LUNCH
  DINNER
  SNACK
}
```

---

## Application Pages / Routing

```
/                     → Dashboard (this week's calendar + quick-add bar)
/recipes              → Recipe knowledge base (grid/list, search, tag filter)
/recipes/new          → Manual recipe entry form
/recipes/[id]         → Recipe detail view (full ingredient list, per-portion toggle)
/plan                 → Weekly planner (drag-and-drop calendar)
/plan/shopping-list   → Generated shopping list for the current week
/settings             → App preferences
```

---

## Key UI Flows

### 1. Add Recipe via URL

```
User pastes URL into Quick Add bar
  → POST /api/scrape?url=...
  → Server fetches HTML with Cheerio
  → Locate <script type="application/ld+json"> blocks
  → Find object with @type = "Recipe"
  → Extract:
      title           ← name
      imageUrl        ← image[0]
      description     ← description
      servingsRaw     ← recipeYield  (e.g. "4 servings")
      servingsCount   ← parse number from recipeYield
      rawIngredients  ← recipeIngredient[]  (array of strings)
  → For each ingredient string:
      parse-ingredient("2½ cups plain flour")
        → { quantity: 2.5, unit: 'cups', name: 'plain flour' }
      quantityPortion = quantity / servingsCount
      fraction.js converts 0.625 → "⅝"
  → Returns fully structured payload
  → User sees preview card with per-portion ingredient list
  → User confirms → saved to DB
  → Recipe appears in knowledge base
```

> **Fallback strategy** for sites without JSON-LD:
> 1. Try Open Graph tags for title + image
> 2. Heuristic Cheerio selectors (`.wprm-recipe-ingredient`, `[itemprop=recipeIngredient]`)
> 3. Return raw text block for manual ingredient entry

### 2. Plan a Meal

```
User navigates to /plan
  → Left panel: searchable, filterable recipe list
  → Right panel: 7-column × 4-row calendar grid (Mon–Sun, Breakfast/Lunch/Dinner/Snack)
  → Drag recipe card → drop onto a day/meal slot
  → MealSlot record created via POST /api/meal-slots
  → Calendar slot updates optimistically in UI
```

### 3. Generate Shopping List

```
User clicks "Shopping List" for current week
  → Aggregates all MealSlot.recipe.ingredients[].quantityPortion
  → Deduplicates matching ingredient names (adds quantities)
  → Groups by category (produce, dairy, pantry…)
  → Renders a printable / copyable checklist
```

---

## Project Structure

```
MealPlanPlus/
├── app/
│   ├── page.tsx                     ← Dashboard
│   ├── layout.tsx
│   ├── recipes/
│   │   ├── page.tsx                 ← Knowledge base
│   │   ├── new/page.tsx             ← Manual add
│   │   └── [id]/page.tsx            ← Detail view
│   ├── plan/
│   │   ├── page.tsx                 ← Weekly calendar
│   │   └── shopping-list/page.tsx
│   ├── settings/page.tsx
│   └── api/
│       ├── scrape/route.ts          ← URL scraper endpoint
│       ├── recipes/route.ts
│       └── meal-slots/route.ts
├── components/
│   ├── calendar/                    ← Weekly grid + dnd-kit logic
│   ├── recipes/                     ← Cards, search bar, detail
│   └── ui/                          ← shadcn/ui primitives
├── lib/
│   ├── db.ts                        ← Prisma client singleton
│   ├── scraper.ts                   ← Cheerio + JSON-LD parsing
│   ├── ingredient-parser.ts         ← parse-ingredient + fraction.js
│   └── utils.ts
├── prisma/
│   └── schema.prisma
├── store/
│   ├── useRecipeStore.ts
│   └── useCalendarStore.ts
├── Dockerfile
├── docker-compose.yml
├── .env.example                     ← DATABASE_URL template
└── PLAN.md                          ← This file
```

---

## Development Phases

### Phase 1 — Foundation & Docker
- [ ] Initialize Next.js 14 project (TypeScript + Tailwind + shadcn/ui)
- [ ] Write `Dockerfile` and `docker-compose.yml`
- [ ] Configure Prisma with PostgreSQL (`DATABASE_URL` via env)
- [ ] Define full schema (Recipe, Ingredient, MealSlot, Tag)
- [ ] Run first migration inside container
- [ ] Verify app + DB health at `http://localhost:3000`

### Phase 2 — Recipe Knowledge Base & Ingredient Extraction
- [ ] Recipe list page (grid/list toggle, search, tag filter)
- [ ] Manual recipe creation form
- [ ] URL scraper API route (Cheerio + JSON-LD parser)
- [ ] Ingredient parser (`parse-ingredient` + `fraction.js`)
- [ ] Per-portion scaling logic
- [ ] Fallback scraping strategy
- [ ] Quick-add bar (paste link → preview card → confirm)

### Phase 3 — Meal Calendar
- [ ] Weekly calendar grid component
- [ ] Drag-and-drop with `dnd-kit`
- [ ] MealSlot creation / deletion
- [ ] Week navigation (prev / next)
- [ ] Optimistic UI updates

### Phase 4 — Shopping List & Polish
- [ ] Shopping list generator (aggregate + deduplicate ingredients)
- [ ] Printable / copyable list format
- [ ] Nutrition summary (optional — OpenFoodFacts API)
- [ ] Mobile responsive layout
- [ ] Dark mode

---

> **Local access after `docker compose up --build`:**
> - App → http://localhost:3000
> - pgAdmin → http://localhost:5050 (email: `admin@mealplan.local` / password: `admin`)
> - Postgres direct → `localhost:5432` (user: `mealplan` / pass: `mealplan` / db: `mealplanplus`)
