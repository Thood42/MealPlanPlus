# Development Guide — MealPlanPlus

## Prerequisites

- **Docker Desktop** — Must be installed and running
- No local Node.js installation required (everything runs in containers)

## First-Time Setup

```bash
# 1. Clone and enter the project
cd MealPlanPlus

# 2. Start the full stack
docker compose up --build

# 3. In a separate terminal, run the initial migration
docker compose exec app npx prisma migrate deploy

# 4. App is now running at http://localhost:3000
```

## Common Workflows

### Adding a New Feature

1. Create/modify files in the appropriate directory
2. The Next.js dev server auto-reloads on file changes (source is volume-mounted)
3. If you modified `prisma/schema.prisma`:
   ```bash
   docker compose exec app npx prisma migrate dev --name <migration_name>
   ```

### Adding a New Page

1. Create a new directory under `app/` matching the desired URL path
2. Add a `page.tsx` file in that directory
3. Add a navigation link in `components/Sidebar.tsx`

### Adding a New API Route

1. Create a new directory under `app/api/`
2. Add a `route.ts` file exporting the desired HTTP methods (GET, POST, PUT, DELETE)
3. Use `prisma` from `@/lib/db` for database operations

### Adding a New UI Component

1. For shadcn/ui-style primitives: add to `components/ui/`
2. For feature components: add to the appropriate feature directory (`components/recipes/`, `components/calendar/`)
3. Use `cn()` from `@/lib/utils` for conditional class merging

### Database Operations

```bash
# Open Prisma Studio (database browser)
docker compose exec app npx prisma studio

# Reset database (drops all data)
docker compose exec app npx prisma migrate reset

# Generate Prisma client after schema changes
docker compose exec app npx prisma generate
```

## Code Conventions

### File Naming
- **Pages**: `page.tsx` (Next.js App Router convention)
- **Components**: PascalCase (e.g., `RecipeCard.tsx`)
- **Utilities**: camelCase (e.g., `scraper.ts`)
- **Stores**: `use<Name>Store.ts` (Zustand convention)

### Component Patterns
- Client components: `'use client'` directive at top
- Server components: default (no directive needed)
- UI primitives: use `React.forwardRef` + `cn()` for className merging
- API routes: export named functions matching HTTP methods

### State Management
- **Zustand stores** for global client state (recipes, calendar)
- **React state** for component-local state (forms, UI toggles)
- **Server fetching** for initial data loads (useEffect + fetch)

### Styling
- Use Tailwind CSS utilities with the project's design tokens
- CSS variables are defined in `app/globals.css`
- Use `cn()` for conditional classes
- Prefer design token colors (`primary`, `muted`, etc.) over raw colors
