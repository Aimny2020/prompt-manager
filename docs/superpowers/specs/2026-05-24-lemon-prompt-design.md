# Lemon Prompt Design Specification

This document details the system design, database schema, user interface guidelines, API routes, and deployment plan for **Lemon Prompt** — a self-hosted, lightweight, high-performance, and beautiful prompt management web application.

---

## 1. Project Overview

Lemon Prompt is designed to help individuals and small teams organize, search, filter, customize, and quickly copy their frequently used prompts. It is deployed as a single-container Next.js full-stack application backed by an SQLite database.

### Core Features
- **Categorization**: Flat category structure with counts.
- **Tagging**: Multi-tag selection for cross-cutting categorization.
- **CRUD Operations**: Complete control over prompt, category, and tag creation/editing/deletion.
- **Search & Filtering**: Fuzzy search matching title, content, description, tags, and category, with filter tags and categories.
- **Quick Copy**: Click-to-copy functionality.
  - If a prompt has no variables, copy it instantly.
  - If a prompt contains variables (e.g., `{{variable_name}}`), trigger an interpolation drawer/modal for filling in values and previewing the final prompt before copying.
  - Keeps track of copy counts to sort prompts by frequency of use.
- **Single-User Authentication**: Secured with a single admin password configured via environment variables.

---

## 2. Technology Stack & Design System

### Technology Stack
- **Framework**: Next.js 15 (App Router, React 19)
- **Styling**: Tailwind CSS (light green/teal palette)
- **Component Library**: shadcn/ui (Radix UI primitives)
- **Icons**: Lucide React
- **ORM / Database**: Prisma with SQLite
- **Security**: JWT-based session token stored in a secure `HttpOnly` cookie.

### Theme & Palette: "Prompt Garden" for Lemon Prompt
Lemon Prompt utilizes a fresh, light-green/teal aesthetic for a clean, non-distracting user interface:
- **Background**: `#F0FDFA` (Teal 50) - Very soft light teal-green.
- **Card Background**: `#FFFFFF` with glassmorphic transparency (`bg-white/80 backdrop-blur-md`) and a thin border `#CCFBF1` (Teal 100).
- **Primary Color**: `#0D9488` (Teal 600) - Used for primary action buttons, active sidebar states, and key highlights.
- **Secondary Color**: `#14B8A6` (Teal 500) - For tag badges, active chips, and borders.
- **Text Color**: `#134E4A` (Teal 900) - Deep forest teal for high contrast and readability.
- **Call-to-Action / Accents**: `#F97316` (Orange 500) - Energetic contrast orange for the copy button and favorite stars.
- **Typography**: Plus Jakarta Sans (Google Fonts) with system fallbacks.

---

## 3. Database Schema

The SQLite schema is modeled via Prisma:

```prisma
datasource db {
  provider = "sqlite"
  url      = env("DATABASE_URL")
}

generator client {
  provider = "prisma-client-js"
}

model Category {
  id        Int      @id @default(autoincrement())
  name      String   @unique
  prompts   Prompt[]
  createdAt DateTime @default(now())
}

model Tag {
  id      Int         @id @default(autoincrement())
  name    String      @unique
  prompts PromptTag[]
}

model Prompt {
  id          Int         @id @default(autoincrement())
  title       String
  content     String      // Supports variables like {{topic}}
  description String?     // Prompt description / guidelines (not copied)
  isFavorite  Boolean     @default(false)
  copyCount   Int         @default(0)
  category    Category?   @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  categoryId  Int?
  tags        PromptTag[]
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}

// Many-to-many join table for Prompt and Tag
model PromptTag {
  prompt   Prompt @relation(fields: [promptId], references: [id], onDelete: Cascade)
  promptId Int
  tag      Tag    @relation(fields: [tagId], references: [id], onDelete: Cascade)
  tagId    Int

  @@id([promptId, tagId])
}
```

---

## 4. UI/UX Structure & Flow

```
+------------------------------------------------------------------------------------+
|                                    LEMON PROMPT                                    |
+------------------------------------+-----------------------------------------------+
|  🍋 Lemon Prompt                   |  [ Search prompts (Cmd+K)               ] [New]|
|                                    +-----------------------------------------------+
|  [All Prompts]             (12)    |  Sort: [ Most Used v ]  Filter: [Category v]  |
|  [★ Favorites]             (3)     +-----------------------------------------------+
|                                    |  +-----------------------------------------+  |
|  Categories:                       |  |  ★  Title of the Prompt    [Category]   |  |
|  - Coding                  (5)     |  |  Description of how to use it...         |  |
|  - Writing                 (4)     |  |  [ Tag1 ] [ Tag2 ]                      |  |
|  - Translation             (3)     |  |                                         |  |
|                                    |  |                          [Copy Prompt]  |  |
|  Tags:                             |  +-----------------------------------------+  |
|  #SQL  #weekly  #marketing         |  +-----------------------------------------+  |
|                                    |  |  ★  Another Prompt         [Category]   |  |
|                                    |  |  Description of how to use it...         |  |
|  +------------------------------+  |  |  [ Tag3 ]                               |  |
|  | Dark/Light |  [Logout Icon]  |  |  |                          [Copy Prompt]  |  |
|  +------------------------------+  |  +-----------------------------------------+  |
+------------------------------------+-----------------------------------------------+
```

### 1. Main Dashboard Layout
- **Left Sidebar**:
  - Logo & Title: Lemon Prompt (with a fresh lemon accent).
  - Navigation links: All, Favorites.
  - Categories list with prompt counters. Includes a settings/manage button to add, rename, or delete categories.
  - Tag Cloud: Clickable tag badges to filter the current view by tags.
  - Bottom Bar: Toggle between light/dark (defaulting to clean light-green theme) and a logout button.
- **Main Panels**:
  - Header: Large search input with fuzzy matching. "Create Prompt" button which opens a slide-over panel.
  - Sorting Toolbar: Select between "Most Frequently Copied", "Newest", or "Alphabetical".
  - Grid of cards: Responsive layout. Each card details title, category, description, tag badges, favorite star, and an orange "Copy" button.

### 2. Variable Interpolation Drawer
- Triggers when clicking "Copy" on a prompt that contains `{{variable_name}}` templates.
- Automatically parses all instances of `{{...}}` and generates input fields for each unique variable.
- Provides a **Live Preview** block below the inputs showing the final compiled prompt in real-time, highlighting the dynamic sections with light green styling.
- Features a big orange "Copy Compiled Prompt" button. Once clicked, copies the text and triggers a green success toast.

---

## 5. Security & Authentication

Lemon Prompt runs as a self-hosted dashboard. To prevent unauthorized public access, a single-user login page is integrated.
1. **Environment Variables**:
   - `ADMIN_PASSWORD`: Plaintext password set when launching the application.
   - `JWT_SECRET`: Secret key used to sign session JWTs.
2. **Session Storage**:
   - The server validates the submitted password against `ADMIN_PASSWORD`.
   - On success, it issues a signed JWT stored in an HTTP-only, secure, and same-site Cookie named `lemon_prompt_token`.
3. **Route Guarding**:
   - Next.js Middleware intercepts all page loads and `/api/...` calls (except `/login` and auth routes).
   - If `lemon_prompt_token` is missing or invalid, it returns `401 Unauthorized` for API routes or redirects pages to `/login`.

---

## 6. API Route Definitions

### Authentication APIs
- `POST /api/auth/login`: Accepts JSON `{ password }`. Compares with `ADMIN_PASSWORD`. Sets Cookie.
- `POST /api/auth/logout`: Clears the session Cookie.

### Category APIs
- `GET /api/categories`: Returns all categories and the counts of prompts inside them.
- `POST /api/categories`: Creates a new category. Body: `{ name }`.
- `PUT /api/categories/[id]`: Renames a category. Body: `{ name }`.
- `DELETE /api/categories/[id]`: Deletes a category. Linked prompts' `categoryId` is set to `NULL`.

### Tag APIs
- `GET /api/tags`: Returns all unique tags.

### Prompt APIs
- `GET /api/prompts`: Returns prompts list. Query parameters:
  - `search` (fuzzy search string)
  - `category` (category ID)
  - `tags` (comma-separated tag names)
  - `sort` (values: `newest`, `popular`, `alpha`)
- `POST /api/prompts`: Creates a new prompt. Body: `{ title, content, description, categoryId, tags: string[] }`.
- `PUT /api/prompts/[id]`: Updates a prompt. Body: `{ title, content, description, categoryId, tags: string[] }`.
- `DELETE /api/prompts/[id]`: Deletes a prompt.
- `POST /api/prompts/[id]/copy`: Increments the prompt's `copyCount` by 1.

---

## 7. Deployment Strategy

### Docker Deployment (Recommended)
A lightweight standalone Docker build.
- **Data Persistence**: The SQLite file (`dev.db`) is stored inside `/app/prisma/` (or customized directory). The host mounts this directory to persist database content across container upgrades.
- **Startup Command**:
  ```bash
  docker run -d \
    --name lemon-prompt \
    -p 3000:3000 \
    -e ADMIN_PASSWORD="your-secure-password" \
    -e JWT_SECRET="your-jwt-secret-key" \
    -v /opt/lemon-prompt/database:/app/prisma \
    lemon-prompt:latest
  ```

---

## 8. Verification Strategy
1. **Compilation Check**: Verify that `npm run build` runs successfully with zero errors.
2. **Schema Migration**: Confirm that `npx prisma db push` syncs SQLite schemas correctly.
3. **Interactive Testing**:
   - Unauthorized page block (auth middleware).
   - Prompt creation, update, deletion.
   - Text copying mechanism (with and without variable interpolation).
   - Fuzzy search and category/tag filters.
