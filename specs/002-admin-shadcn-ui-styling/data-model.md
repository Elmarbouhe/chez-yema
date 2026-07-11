# Data Model & Style Contract: Centralize Admin Theme & Styling with shadcn/ui

**Feature**: `002-admin-shadcn-ui-styling` | **Date**: 2026-07-09

This feature does not introduce any new database tables, columns, or backend entities. However, it establishes a type-safe interface for CSS variable mappings and UI component contracts.

---

## 1. Centralized Style Schema (CSS Custom Properties)

The following style contract must be declared in `app/globals.css` and consumed via Tailwind CSS utility classes:

### Base Variables (Light Mode Default)
- `--background`: Page background color (`#ffffff`)
- `--foreground`: Primary text color (`#09090b`)
- `--card`: Card container background (`#ffffff`)
- `--card-foreground`: Card text color (`#09090b`)
- `--popover`: Dropdown/popover background (`#ffffff`)
- `--popover-foreground`: Dropdown text color (`#09090b`)
- `--primary`: Main brand accent color (`#e05b1a` orange)
- `--primary-foreground`: Primary action button text (`#fafafa`)
- `--secondary`: Secondary background/fill (`#f4f4f5`)
- `--secondary-foreground`: Secondary text color (`#18181b`)
- `--muted`: Muted background or border (`#f4f4f5`)
- `--muted-foreground`: Muted text color (`#71717a`)
- `--accent`: Accent hover background (`#f4f4f5`)
- `--accent-foreground`: Accent hover text (`#18181b`)
- `--destructive`: Danger/error state background (`#ef4444`)
- `--destructive-foreground`: Danger text color (`#fafafa`)
- `--border`: Border element styling (`#e4e4e7`)
- `--input`: Form input border color (`#e4e4e7`)
- `--ring`: Interactive focus ring color (`#e05b1a`)
- `--radius`: Global border-radius token (`0.5rem`)

### Dark Mode Override
Under `@media (prefers-color-scheme: dark)` or when the `.dark` class is applied:
- `--background`: Page background color (`#09090b`)
- `--foreground`: Primary text color (`#fafafa`)
- `--card`: Card container background (`#18181b`)
- `--card-foreground`: Card text color (`#fafafa`)
- `--popover`: Dropdown background (`#18181b`)
- `--popover-foreground`: Dropdown text color (`#fafafa`)
- `--primary`: Main brand accent color (`#e05b1a`)
- `--primary-foreground`: Primary action button text (`#fafafa`)
- `--secondary`: Secondary background (`#27272a`)
- `--secondary-foreground`: Secondary text (`#fafafa`)
- `--muted`: Muted background (`#27272a`)
- `--muted-foreground`: Muted text color (`#a1a1aa`)
- `--accent`: Accent hover background (`#27272a`)
- `--accent-foreground`: Accent hover text (`#fafafa`)
- `--destructive`: Danger background (`#7f1d1d`)
- `--destructive-foreground`: Danger text (`#fafafa`)
- `--border`: Border element styling (`#27272a`)
- `--input`: Form input border color (`#27272a`)
- `--ring`: Interactive focus ring color (`#e05b1a`)

---

## 2. Component Design & Prop Contracts

All custom-styled UI elements are refactored to use standard shadcn React component props.

### Table Component (`components/ui/table.tsx`)
- Encapsulates: `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableHead`, `TableRow`, `TableCell`, `TableCaption`
- Inherits default `React.HTMLAttributes<HTMLTableElement>` style classes.

### Button Component (`components/ui/button.tsx`)
- Variant variants supported via `class-variance-authority`:
  - `default`: `bg-primary text-primary-foreground hover:bg-primary/90`
  - `destructive`: `bg-destructive text-destructive-foreground hover:bg-destructive/90`
  - `outline`: `border border-input bg-background hover:bg-accent hover:text-accent-foreground`
  - `secondary`: `bg-secondary text-secondary-foreground hover:bg-secondary/80`
  - `ghost`: `hover:bg-accent hover:text-accent-foreground`
  - `link`: `text-primary underline-offset-4 hover:underline`
- Size variants:
  - `default`: `h-10 px-4 py-2`
  - `sm`: `h-9 rounded-md px-3`
  - `lg`: `h-11 rounded-md px-8`
  - `icon`: `h-10 w-10`

### Badge Component (`components/ui/badge.tsx`)
- Variant variants supported:
  - `default`: `bg-primary text-primary-foreground`
  - `secondary`: `bg-secondary text-secondary-foreground`
  - `destructive`: `bg-destructive text-destructive-foreground`
  - `outline`: `text-foreground border border-border`

### Card Component (`components/ui/card.tsx`)
- Encapsulates: `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`, `CardFooter`
- Wraps markup in styled Tailwind containers (`bg-card text-card-foreground border border-border rounded-xl shadow`).
