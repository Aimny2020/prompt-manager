# Lemon Prompt Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build "Lemon Prompt", a beautiful self-hosted prompt manager using Next.js, SQLite, Prisma, and shadcn/ui, featuring quick copying, template variable substitution, single-user auth, and a fresh light-green UI theme.

**Architecture:** A monolithic Next.js App Router project that embeds API routes and UI components. All persistent data resides in a local SQLite file managed via Prisma ORM. Access is protected by an HttpOnly JWT cookie checked via Next.js Middleware against an `ADMIN_PASSWORD` environment variable.

**Tech Stack:** Next.js 15, React 19, TypeScript, Tailwind CSS, Prisma, SQLite, Vitest, Lucide React, Docker.

---

### Task 1: Next.js Project Bootstrap & Tooling Setup

**Files:**
- Create: `vitest.config.ts`
- Create: `src/lib/__tests__/init.test.ts`
- Modify: `package.json`

- [ ] **Step 1: Bootstrap Next.js App Router**

Run:
```bash
npx -y create-next-app@latest ./ --typescript --tailwind --eslint --src-dir --app --import-alias "@/*" --use-npm --yes
```

- [ ] **Step 2: Install Base Dependencies**

Run:
```bash
npm install prisma @prisma/client lucide-react jose
npm install --save-dev vitest @types/node
```

- [ ] **Step 3: Create Vitest Configuration**

Create `vitest.config.ts` with the following content:
```typescript
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
  test: {
    environment: 'node',
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
});
```

- [ ] **Step 4: Update package.json scripts**

Modify `package.json` to add the test script:
```json
"scripts": {
  "dev": "next dev",
  "build": "next build",
  "start": "next start",
  "lint": "next lint",
  "test": "vitest run"
}
```

- [ ] **Step 5: Write initialization test**

Create `src/lib/__tests__/init.test.ts` to verify the testing environment:
```typescript
import { describe, it, expect } from 'vitest';

describe('Initialization', () => {
  it('should run tests successfully', () => {
    expect(1 + 1).toBe(2);
  });
});
```

- [ ] **Step 6: Run tests to verify setup**

Run: `npm run test`
Expected: PASS with 1 test verified.

- [ ] **Step 7: Commit**

Run:
```bash
git add package.json package-lock.json vitest.config.ts src/lib/__tests__/init.test.ts
git commit -m "chore: bootstrap nextjs app and setup vitest"
```

---

### Task 2: Prisma SQLite Schema & Client Initialization

**Files:**
- Create: `prisma/schema.prisma`
- Create: `src/lib/db.ts`

- [ ] **Step 1: Initialize Prisma schema**

Create `prisma/schema.prisma` with:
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
  content     String
  description String?
  isFavorite  Boolean     @default(false)
  copyCount   Int         @default(0)
  category    Category?   @relation(fields: [categoryId], references: [id], onDelete: SetNull)
  categoryId  Int?
  tags        PromptTag[]
  createdAt   DateTime    @default(now())
  updatedAt   DateTime    @updatedAt
}

model PromptTag {
  prompt   Prompt @relation(fields: [promptId], references: [id], onDelete: Cascade)
  promptId Int
  tag      Tag    @relation(fields: [tagId], references: [id], onDelete: Cascade)
  tagId    Int

  @@id([promptId, tagId])
}
```

- [ ] **Step 2: Create DB Client Utility**

Create `src/lib/db.ts` to export Prisma Client:
```typescript
import { PrismaClient } from '@prisma/client';

const globalForPrisma = global as unknown as { prisma: PrismaClient };

export const db =
  globalForPrisma.prisma ||
  new PrismaClient({
    log: ['query'],
  });

if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = db;
```

- [ ] **Step 3: Setup database file and run migrations**

Create `.env` file containing:
```env
DATABASE_URL="file:./dev.db"
ADMIN_PASSWORD="lemon"
JWT_SECRET="lemon-prompt-super-secret-key-at-least-32-chars-long"
```

Run:
```bash
npx prisma db push
```
Expected: Database schema pushed successfully.

- [ ] **Step 4: Commit**

Run:
```bash
git add prisma/schema.prisma src/lib/db.ts .env
git commit -m "feat: initialize prisma schema and db connection"
```

---

### Task 3: Authentication and Session Manager (TDD)

**Files:**
- Create: `src/lib/__tests__/auth.test.ts`
- Create: `src/lib/auth.ts`

- [ ] **Step 1: Write authentication utility test**

Create `src/lib/__tests__/auth.test.ts`:
```typescript
import { describe, it, expect, beforeAll } from 'vitest';
import { hashPassword, verifyPassword, signJWT, verifyJWT } from '../auth';

describe('Auth Utilities', () => {
  const password = 'my-secret-password';
  let hashedPassword = '';

  beforeAll(() => {
    hashedPassword = hashPassword(password);
  });

  it('should hash and verify passwords correctly', () => {
    expect(verifyPassword(password, hashedPassword)).toBe(true);
    expect(verifyPassword('wrong-password', hashedPassword)).toBe(false);
  });

  it('should sign and verify JWT tokens', async () => {
    const payload = { role: 'admin' };
    const token = await signJWT(payload);
    expect(token).toBeTypeOf('string');

    const decoded = await verifyJWT(token);
    expect(decoded.role).toBe('admin');
  });

  it('should fail verification for tampered token', async () => {
    const payload = { role: 'admin' };
    const token = await signJWT(payload);
    const tampered = token + 'tampered';
    
    await expect(verifyJWT(tampered)).rejects.toThrow();
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npm run test src/lib/__tests__/auth.test.ts`
Expected: FAIL due to import failures.

- [ ] **Step 3: Implement Authentication Utilities**

Create `src/lib/auth.ts` using Node `crypto` and `jose`:
```typescript
import crypto from 'crypto';
import { SignJWT, jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'lemon-prompt-super-secret-key-at-least-32-chars-long'
);

export function hashPassword(password: string): string {
  // Simple SHA-256 hash for single-user auth
  return crypto.createHash('sha256').update(password).digest('hex');
}

export function verifyPassword(password: string, hash: string): boolean {
  const incomingHash = hashPassword(password);
  return crypto.timingSafeEqual(
    Buffer.from(incomingHash, 'hex'),
    Buffer.from(hash, 'hex')
  );
}

export async function signJWT(payload: any): Promise<string> {
  return new SignJWT(payload)
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(JWT_SECRET);
}

export async function verifyJWT(token: string): Promise<any> {
  const { payload } = await jwtVerify(token, JWT_SECRET);
  return payload;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test src/lib/__tests__/auth.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

Run:
```bash
git add src/lib/auth.ts src/lib/__tests__/auth.test.ts
git commit -m "feat: implement auth password hashing and JWT utility"
```

---

### Task 4: Next.js Auth Middleware Guard

**Files:**
- Create: `src/middleware.ts`

- [ ] **Step 1: Write Route Protection Middleware**

Create `src/middleware.ts`:
```typescript
import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { jwtVerify } from 'jose';

const JWT_SECRET = new TextEncoder().encode(
  process.env.JWT_SECRET || 'lemon-prompt-super-secret-key-at-least-32-chars-long'
);

export async function middleware(request: NextRequest) {
  const path = request.nextUrl.pathname;

  // Define public paths that do not require auth
  if (
    path === '/login' ||
    path.startsWith('/api/auth/login') ||
    path.startsWith('/_next') ||
    path.includes('.')
  ) {
    return NextResponse.next();
  }

  const token = request.cookies.get('lemon_prompt_token')?.value;

  if (!token) {
    return handleUnauthorized(request, path);
  }

  try {
    await jwtVerify(token, JWT_SECRET);
    return NextResponse.next();
  } catch (error) {
    return handleUnauthorized(request, path);
  }
}

function handleUnauthorized(request: NextRequest, path: string) {
  if (path.startsWith('/api/')) {
    return new NextResponse(
      JSON.stringify({ error: 'Unauthorized' }),
      { status: 401, headers: { 'Content-Type': 'application/json' } }
    );
  }
  return NextResponse.redirect(new URL('/login', request.url));
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
```

- [ ] **Step 2: Commit**

Run:
```bash
git add src/middleware.ts
git commit -m "feat: add route guarding middleware"
```

---

### Task 5: Authentication API Routes & Login Page

**Files:**
- Create: `src/app/api/auth/login/route.ts`
- Create: `src/app/api/auth/logout/route.ts`
- Create: `src/app/login/page.tsx`

- [ ] **Step 1: Create Login API Route**

Create `src/app/api/auth/login/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, verifyPassword, signJWT } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();
    const configPassword = process.env.ADMIN_PASSWORD || 'lemon';

    // Hash config password to match database hashed style storage timing checks
    const configHashed = hashPassword(configPassword);
    
    if (!verifyPassword(password, configHashed)) {
      return NextResponse.json({ error: '密码错误' }, { status: 401 });
    }

    const token = await signJWT({ user: 'admin' });
    const response = NextResponse.json({ success: true });
    
    // Set HTTP-only Cookie
    response.cookies.set({
      name: 'lemon_prompt_token',
      value: token,
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 60 * 60 * 24 * 7, // 7 days
      path: '/',
    });

    return response;
  } catch (error) {
    return NextResponse.json({ error: '系统内部错误' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Create Logout API Route**

Create `src/app/api/auth/logout/route.ts`:
```typescript
import { NextResponse } from 'next/server';

export async function POST() {
  const response = NextResponse.json({ success: true });
  response.cookies.set({
    name: 'lemon_prompt_token',
    value: '',
    httpOnly: true,
    maxAge: 0,
    path: '/',
  });
  return response;
}
```

- [ ] **Step 3: Create Login Page**

Create `src/app/login/page.tsx` with light green visual branding:
```tsx
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || '登录失败');
      }

      router.push('/');
      router.refresh();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center bg-[#F0FDFA] p-4 font-sans selection:bg-[#CCFBF1]">
      <div className="w-full max-w-md bg-white/80 backdrop-blur-md rounded-2xl shadow-xl shadow-teal-900/5 border border-teal-100 p-8 space-y-6">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-full bg-teal-100 text-[#0D9488] text-3xl font-bold animate-pulse">
            🍋
          </div>
          <h1 className="text-2xl font-bold text-[#134E4A]">Lemon Prompt</h1>
          <p className="text-sm text-teal-700/80">提示词管理，清新又快捷</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-semibold text-[#134E4A]" htmlFor="password">
              管理员密码
            </label>
            <input
              id="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="请输入管理员密码"
              className="w-full px-4 py-3 rounded-xl border border-teal-200 outline-none text-[#134E4A] focus:border-[#0D9488] focus:ring-2 focus:ring-[#CCFBF1] transition-all bg-white"
              required
            />
          </div>

          {error && (
            <p className="text-sm text-rose-600 bg-rose-50 border border-rose-100 px-3 py-2 rounded-lg">
              ⚠️ {error}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full cursor-pointer py-3 px-4 bg-[#0D9488] hover:bg-[#14B8A6] disabled:bg-teal-200 text-white font-semibold rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center gap-2"
          >
            {loading ? '正在验证...' : '进入花园 🍋'}
          </button>
        </form>
      </div>
    </main>
  );
}
```

- [ ] **Step 4: Commit**

Run:
```bash
git add src/app/api/auth/login/route.ts src/app/api/auth/logout/route.ts src/app/login/page.tsx
git commit -m "feat: implement authentication API routes and login interface"
```

---

### Task 6: Prompt Parsing & Tag Utility (TDD)

**Files:**
- Create: `src/lib/__tests__/prompt-utils.test.ts`
- Create: `src/lib/prompt-utils.ts`

- [ ] **Step 1: Write template variable parsing and tag utility tests**

Create `src/lib/__tests__/prompt-utils.test.ts`:
```typescript
import { describe, it, expect } from 'vitest';
import { extractVariables, parseTags } from '../prompt-utils';

describe('Prompt Utilities', () => {
  it('should parse template variables successfully', () => {
    const text = 'Translate {{text}} to {{language}}. Ensure tone is {{tone}}.';
    const variables = extractVariables(text);
    expect(variables).toEqual(['text', 'language', 'tone']);
  });

  it('should return empty list when no variables exist', () => {
    const text = 'No variables here.';
    expect(extractVariables(text)).toEqual([]);
  });

  it('should return unique variables preserving ordering', () => {
    const text = 'Repeat {{item}}, write details on {{item}} and {{desc}}.';
    expect(extractVariables(text)).toEqual(['item', 'desc']);
  });

  it('should clean and deduplicate tags', () => {
    const rawTags = [' SQL ', 'sql', '  Python', 'SQL'];
    expect(parseTags(rawTags)).toEqual(['SQL', 'Python']);
  });
});
```

- [ ] **Step 2: Run tests to verify failure**

Run: `npm run test src/lib/__tests__/prompt-utils.test.ts`
Expected: FAIL.

- [ ] **Step 3: Implement Prompt Utilities**

Create `src/lib/prompt-utils.ts`:
```typescript
export function extractVariables(content: string): string[] {
  const regex = /\{\{([^}]+)\}\}/g;
  const matches: string[] = [];
  let match;
  
  while ((match = regex.exec(content)) !== null) {
    const cleanVar = match[1].trim();
    if (cleanVar && !matches.includes(cleanVar)) {
      matches.push(cleanVar);
    }
  }
  
  return matches;
}

export function parseTags(tags: string[]): string[] {
  const uniqueTags: string[] = [];
  
  for (const tag of tags) {
    const cleanTag = tag.trim();
    if (!cleanTag) continue;
    
    // Perform case insensitive matching to deduplicate but keep original case
    const matchIdx = uniqueTags.findIndex(t => t.toLowerCase() === cleanTag.toLowerCase());
    if (matchIdx === -1) {
      uniqueTags.push(cleanTag);
    }
  }
  
  return uniqueTags;
}
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npm run test src/lib/__tests__/prompt-utils.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

Run:
```bash
git add src/lib/prompt-utils.ts src/lib/__tests__/prompt-utils.test.ts
git commit -m "feat: implement prompt template variable extraction and tag parsing with unit tests"
```

---

### Task 7: CRUD API Routes for Category & Tag

**Files:**
- Create: `src/app/api/categories/route.ts`
- Create: `src/app/api/categories/[id]/route.ts`
- Create: `src/app/api/tags/route.ts`

- [ ] **Step 1: Create Categories Base API (GET & POST)**

Create `src/app/api/categories/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const categories = await db.category.findMany({
      include: {
        _count: {
          select: { prompts: true }
        }
      },
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(categories);
  } catch (error) {
    return NextResponse.json({ error: '获取分类失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { name } = await request.json();
    const cleanName = name?.trim();
    
    if (!cleanName) {
      return NextResponse.json({ error: '分类名称不能为空' }, { status: 400 });
    }

    const category = await db.category.create({
      data: { name: cleanName }
    });
    
    return NextResponse.json(category, { status: 201 });
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: '分类名称已存在' }, { status: 400 });
    }
    return NextResponse.json({ error: '创建分类失败' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Create Category Edit/Delete API (PUT & DELETE)**

Create `src/app/api/categories/[id]/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface Context {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const { name } = await request.json();
    const cleanName = name?.trim();
    
    if (!cleanName) {
      return NextResponse.json({ error: '分类名称不能为空' }, { status: 400 });
    }

    const category = await db.category.update({
      where: { id: parseInt(id) },
      data: { name: cleanName }
    });

    return NextResponse.json(category);
  } catch (error: any) {
    if (error.code === 'P2002') {
      return NextResponse.json({ error: '分类名称已存在' }, { status: 400 });
    }
    return NextResponse.json({ error: '更新分类失败' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    await db.category.delete({
      where: { id: parseInt(id) }
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: '删除分类失败' }, { status: 500 });
  }
}
```

- [ ] **Step 3: Create Tags API (GET)**

Create `src/app/api/tags/route.ts`:
```typescript
import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const tags = await db.tag.findMany({
      orderBy: { name: 'asc' }
    });
    return NextResponse.json(tags);
  } catch (error) {
    return NextResponse.json({ error: '获取标签失败' }, { status: 500 });
  }
}
```

- [ ] **Step 4: Commit**

Run:
```bash
git add src/app/api/categories src/app/api/tags
git commit -m "feat: implement category CRUD and tag lookup API endpoints"
```

---

### Task 8: CRUD API Routes for Prompts

**Files:**
- Create: `src/app/api/prompts/route.ts`
- Create: `src/app/api/prompts/[id]/route.ts`
- Create: `src/app/api/prompts/[id]/copy/route.ts`

- [ ] **Step 1: Create Prompts Base API (GET & POST)**

Create `src/app/api/prompts/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseTags } from '@/lib/prompt-utils';

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const search = searchParams.get('search') || '';
    const category = searchParams.get('category');
    const tagsString = searchParams.get('tags');
    const sort = searchParams.get('sort') || 'newest';

    const whereClause: any = {};

    // Fuzzy search matching title, content, description
    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
        { description: { contains: search } }
      ];
    }

    // Category filter
    if (category) {
      whereClause.categoryId = category === 'null' ? null : parseInt(category);
    }

    // Tag intersection filter
    if (tagsString) {
      const tagList = tagsString.split(',').filter(Boolean);
      if (tagList.length > 0) {
        whereClause.AND = tagList.map(tagName => ({
          tags: {
            some: {
              tag: { name: tagName }
            }
          }
        }));
      }
    }

    // Sorting rule
    let orderByClause: any = { createdAt: 'desc' };
    if (sort === 'popular') {
      orderByClause = { copyCount: 'desc' };
    } else if (sort === 'alpha') {
      orderByClause = { title: 'asc' };
    }

    const prompts = await db.prompt.findMany({
      where: whereClause,
      include: {
        category: true,
        tags: {
          include: { tag: true }
        }
      },
      orderBy: orderByClause
    });

    return NextResponse.json(prompts);
  } catch (error) {
    return NextResponse.json({ error: '获取提示词失败' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, content, description, categoryId, tags = [] } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: '标题与主要内容不能为空' }, { status: 400 });
    }

    const cleanTags = parseTags(tags);

    const prompt = await db.prompt.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        description: description?.trim() || null,
        categoryId: categoryId ? parseInt(categoryId) : null,
        tags: {
          create: await Promise.all(
            cleanTags.map(async (tagName) => {
              const tag = await db.tag.upsert({
                where: { name: tagName },
                update: {},
                create: { name: tagName }
              });
              return {
                tag: { connect: { id: tag.id } }
              };
            })
          )
        }
      },
      include: {
        category: true,
        tags: {
          include: { tag: true }
        }
      }
    });

    return NextResponse.json(prompt, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: '创建提示词失败' }, { status: 500 });
  }
}
```

- [ ] **Step 2: Create Prompt Edit/Delete API (PUT & DELETE)**

Create `src/app/api/prompts/[id]/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { parseTags } from '@/lib/prompt-utils';

interface Context {
  params: Promise<{ id: string }>;
}

export async function PUT(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const body = await request.json();
    const { title, content, description, categoryId, tags = [], isFavorite } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: '标题与主要内容不能为空' }, { status: 400 });
    }

    const cleanTags = parseTags(tags);
    const promptId = parseInt(id);

    // Delete existing tag links
    await db.promptTag.deleteMany({
      where: { promptId }
    });

    const updatedPrompt = await db.prompt.update({
      where: { id: promptId },
      data: {
        title: title.trim(),
        content: content.trim(),
        description: description?.trim() || null,
        categoryId: categoryId ? parseInt(categoryId) : null,
        isFavorite: isFavorite !== undefined ? isFavorite : undefined,
        tags: {
          create: await Promise.all(
            cleanTags.map(async (tagName) => {
              const tag = await db.tag.upsert({
                where: { name: tagName },
                update: {},
                create: { name: tagName }
              });
              return {
                tag: { connect: { id: tag.id } }
              };
            })
          )
        }
      },
      include: {
        category: true,
        tags: {
          include: { tag: true }
        }
      }
    });

    return NextResponse.json(updatedPrompt);
  } catch (error) {
    return NextResponse.json({ error: '修改提示词失败' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const promptId = parseInt(id);
    
    await db.prompt.delete({
      where: { id: promptId }
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: '删除提示词失败' }, { status: 500 });
  }
}
```

- [ ] **Step 3: Create Prompt Copy API (POST)**

Create `src/app/api/prompts/[id]/copy/route.ts`:
```typescript
import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface Context {
  params: Promise<{ id: string }>;
}

export async function POST(request: NextRequest, { params }: Context) {
  try {
    const { id } = await params;
    const updated = await db.prompt.update({
      where: { id: parseInt(id) },
      data: {
        copyCount: {
          increment: 1
        }
      }
    });
    return NextResponse.json({ success: true, copyCount: updated.copyCount });
  } catch (error) {
    return NextResponse.json({ error: '增加复制计数失败' }, { status: 500 });
  }
}
```

- [ ] **Step 4: Commit**

Run:
```bash
git add src/app/api/prompts
git commit -m "feat: implement prompt CRUD endpoints and copy increment tracking"
```

---

### Task 9: Design System Integration & Components Setup

**Files:**
- Modify: `src/app/globals.css`
- Modify: `src/app/layout.tsx`
- Create: `src/components/sidebar.tsx`

- [ ] **Step 1: Integrate Lemon Prompt Green Palette into CSS**

Modify `src/app/globals.css` to define our custom color tokens and styles:
```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300;400;500;600;700&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

@layer base {
  body {
    background-color: #F0FDFA;
    color: #134E4A;
    font-family: 'Plus Jakarta Sans', system-ui, -apple-system, sans-serif;
  }
}

.glass-card {
  background: rgba(255, 255, 255, 0.8);
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid rgba(204, 251, 241, 0.6);
}

.scrollbar-hide::-webkit-scrollbar {
  display: none;
}
.scrollbar-hide {
  -ms-overflow-style: none;
  scrollbar-width: none;
}
```

- [ ] **Step 2: Create Global Providers file**

Create `src/app/providers.tsx` to handle Toast messages (custom lightweight dynamic toast helper):
```tsx
'use client';

import React, { createContext, useContext, useState } from 'react';

type ToastContextType = {
  toast: (message: string, type?: 'success' | 'error') => void;
};

const ToastContext = createContext<ToastContextType | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<{ id: number; message: string; type: 'success' | 'error' }[]>([]);

  const toast = (message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now();
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3000);
  };

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div className="fixed bottom-5 right-5 z-50 flex flex-col gap-2">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`px-4 py-3 rounded-xl shadow-lg border text-sm font-semibold transition-all animate-bounce flex items-center gap-2 ${
              t.type === 'success'
                ? 'bg-teal-50 border-teal-200 text-[#0d9488]'
                : 'bg-rose-50 border-rose-200 text-rose-600'
            }`}
          >
            {t.type === 'success' ? '✨' : '⚠️'} {t.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
```

- [ ] **Step 3: Modify layout.tsx**

Update `src/app/layout.tsx` to embed ToastProvider and root styles:
```tsx
import type { Metadata } from 'next';
import './globals.css';
import { ToastProvider } from './providers';

export const metadata: Metadata = {
  title: 'Lemon Prompt - 柠檬提示词花园',
  description: '快速、优雅的提示词复制管理中心',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
```

- [ ] **Step 4: Create Sidebar Component**

Create `src/components/sidebar.tsx` showing Categories, Tags, and Category management:
```tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/app/providers';

interface Category {
  id: number;
  name: string;
  _count?: { prompts: number };
}

interface Tag {
  id: number;
  name: string;
}

interface SidebarProps {
  activeCategory: string | null;
  setActiveCategory: (cat: string | null) => void;
  activeTags: string[];
  toggleTag: (tag: string) => void;
  categories: Category[];
  tags: Tag[];
  refreshCategories: () => void;
}

export default function Sidebar({
  activeCategory,
  setActiveCategory,
  activeTags,
  toggleTag,
  categories,
  tags,
  refreshCategories,
}: SidebarProps) {
  const { toast } = useToast();
  const [showManage, setShowManage] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCatName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '创建失败');
      
      toast('分类创建成功');
      setNewCatName('');
      refreshCategories();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleEditCategory = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '重命名失败');

      toast('分类已重命名');
      setEditingCatId(null);
      setEditingName('');
      refreshCategories();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm('确定要删除该分类吗？分类下的提示词将被归为“未分类”。')) return;
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');

      toast('分类已删除');
      if (activeCategory === String(id)) setActiveCategory(null);
      refreshCategories();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (err) {
      toast('登出失败', 'error');
    }
  };

  return (
    <aside className="w-80 border-r border-teal-100 bg-[#E6FDF9]/50 flex flex-col h-screen overflow-hidden">
      {/* Brand Header */}
      <div className="p-6 border-b border-teal-100/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-3xl">🍋</span>
          <span className="text-xl font-bold text-[#134E4A] tracking-wide">Lemon Prompt</span>
        </div>
      </div>

      {/* Navigation & Categories List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
        {/* Basic Filters */}
        <div className="space-y-1">
          <button
            onClick={() => setActiveCategory(null)}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeCategory === null
                ? 'bg-[#0D9488] text-white'
                : 'text-teal-800 hover:bg-teal-50'
            }`}
          >
            📋 全部提示词
          </button>
          <button
            onClick={() => setActiveCategory('favorite')}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeCategory === 'favorite'
                ? 'bg-[#0D9488] text-white'
                : 'text-teal-800 hover:bg-teal-50'
            }`}
          >
            ⭐ 星标收藏
          </button>
        </div>

        {/* Categories Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2 text-xs font-bold text-[#134E4A]/60 tracking-wider">
            <span>分类管理</span>
            <button
              onClick={() => setShowManage(!showManage)}
              className="text-[#0D9488] hover:text-[#14B8A6] cursor-pointer text-xs font-semibold"
            >
              {showManage ? '完成' : '编辑'}
            </button>
          </div>

          <div className="space-y-1">
            {categories.map((cat) => (
              <div key={cat.id} className="group flex items-center justify-between gap-1 w-full">
                {editingCatId === cat.id ? (
                  <div className="flex items-center gap-1 w-full px-2">
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs border border-teal-300 rounded"
                    />
                    <button
                      onClick={() => handleEditCategory(cat.id)}
                      className="text-teal-600 font-bold text-xs"
                    >
                      保存
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setActiveCategory(String(cat.id))}
                    className={`flex-1 text-left px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer flex items-center justify-between ${
                      activeCategory === String(cat.id)
                        ? 'bg-teal-100 text-[#0d9488] font-semibold'
                        : 'text-teal-900/80 hover:bg-teal-50/50'
                    }`}
                  >
                    <span>📁 {cat.name}</span>
                    <span className="text-xs bg-teal-50 text-[#0d9488] px-2 py-0.5 rounded-full font-bold">
                      {cat._count?.prompts || 0}
                    </span>
                  </button>
                )}

                {showManage && (
                  <div className="flex items-center gap-1 pr-2">
                    <button
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setEditingName(cat.name);
                      }}
                      className="text-xs text-teal-600 hover:underline cursor-pointer"
                    >
                      改
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="text-xs text-rose-600 hover:underline cursor-pointer"
                    >
                      删
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {showManage && (
            <form onSubmit={handleAddCategory} className="flex items-center gap-1 mt-2 px-2">
              <input
                type="text"
                placeholder="新增分类..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded border border-teal-200 bg-white outline-none focus:border-teal-500"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#0D9488] hover:bg-[#14B8A6] text-white text-xs font-semibold rounded cursor-pointer"
              >
                +
              </button>
            </form>
          )}
        </div>

        {/* Tags Section */}
        {tags.length > 0 && (
          <div className="space-y-3">
            <span className="px-2 text-xs font-bold text-[#134E4A]/60 tracking-wider">
              标签过滤
            </span>
            <div className="flex flex-wrap gap-1.5 p-2">
              {tags.map((tag) => {
                const isSelected = activeTags.includes(tag.name);
                return (
                  <button
                    key={tag.id}
                    onClick={() => toggleTag(tag.name)}
                    className={`cursor-pointer px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                      isSelected
                        ? 'bg-[#14B8A6] border-[#14B8A6] text-white shadow-sm'
                        : 'bg-white border-teal-100 text-teal-900 hover:bg-teal-50'
                    }`}
                  >
                    #{tag.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Logout & Footer */}
      <div className="p-4 border-t border-teal-100/50 bg-[#E6FDF9]/30 flex items-center justify-between">
        <span className="text-xs text-teal-800/60 font-semibold">Version 1.0.0</span>
        <button
          onClick={handleLogout}
          className="cursor-pointer text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
        >
          🚶 退出系统
        </button>
      </div>
    </aside>
  );
}
```

- [ ] **Step 5: Commit**

Run:
```bash
git add src/app/globals.css src/app/providers.tsx src/app/layout.tsx src/components/sidebar.tsx
git commit -m "feat: setup design system stylesheet, toast provider, and sidebar component"
```

---

### Task 10: Prompt Card & Variable Copy Drawer

**Files:**
- Create: `src/components/prompt-card.tsx`
- Create: `src/components/copy-dialog.tsx`

- [ ] **Step 1: Create Copy Dialog Component**

Create `src/components/copy-dialog.tsx` for prompt variable interpolation:
```tsx
'use client';

import React, { useState, useEffect } from 'react';
import { extractVariables } from '@/lib/prompt-utils';
import { useToast } from '@/app/providers';

interface CopyDialogProps {
  prompt: { id: number; title: string; content: string } | null;
  onClose: () => void;
  onCopied: () => void;
}

export default function CopyDialog({ prompt, onClose, onCopied }: CopyDialogProps) {
  const { toast } = useToast();
  const [variables, setVariables] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [compiled, setCompiled] = useState('');

  useEffect(() => {
    if (prompt) {
      const vars = extractVariables(prompt.content);
      setVariables(vars);
      const initialValues: Record<string, string> = {};
      vars.forEach((v) => {
        initialValues[v] = '';
      });
      setValues(initialValues);
    }
  }, [prompt]);

  useEffect(() => {
    if (!prompt) return;
    let text = prompt.content;
    variables.forEach((v) => {
      const replValue = values[v] || `[${v}]`;
      // Replace all occurrences of {{v}}
      text = text.split(`{{${v}}}`).join(replValue);
    });
    setCompiled(text);
  }, [values, prompt, variables]);

  if (!prompt) return null;

  const handleInputChange = (variable: string, val: string) => {
    setValues((prev) => ({ ...prev, [variable]: val }));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(compiled);
      toast('变量替换成功并复制！');
      
      // Update usage count
      await fetch(`/api/prompts/${prompt.id}/copy`, { method: 'POST' });
      onCopied();
      onClose();
    } catch (err) {
      toast('复制到剪切板失败', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-teal-900/10 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-teal-100 shadow-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-teal-50 pb-3">
          <h3 className="text-lg font-bold text-[#134E4A]">🍋 填充参数并复制</h3>
          <button
            onClick={onClose}
            className="text-teal-900/60 hover:text-teal-900 font-bold text-sm cursor-pointer"
          >
            关闭
          </button>
        </div>

        {/* Input Form Fields */}
        <div className="space-y-3">
          {variables.map((variable) => (
            <div key={variable} className="space-y-1 flex flex-col">
              <label className="text-xs font-bold text-[#134E4A]/80">参数: {variable}</label>
              <input
                type="text"
                value={values[variable] || ''}
                onChange={(e) => handleInputChange(variable, e.target.value)}
                placeholder={`请输入 ${variable}`}
                className="px-3 py-2 text-sm border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] focus:ring-1 focus:ring-teal-100 bg-white text-[#134E4A]"
              />
            </div>
          ))}
        </div>

        {/* Compiled Live Preview */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#134E4A]/60">实时预览效果</span>
          <div className="p-4 bg-teal-50/50 rounded-xl border border-teal-100 text-sm text-[#134E4A] max-h-48 overflow-y-auto whitespace-pre-wrap font-mono">
            {compiled}
          </div>
        </div>

        {/* Actions */}
        <button
          onClick={handleCopy}
          className="w-full py-3 bg-[#F97316] hover:bg-[#EA580C] text-white font-bold rounded-xl cursor-pointer shadow-md transition-all active:scale-95 text-center flex items-center justify-center"
        >
          📋 复制编译内容
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: Create Prompt Card Component**

Create `src/components/prompt-card.tsx` rendering category tags, star and copy buttons:
```tsx
'use client';

import React, { useState } from 'react';
import { extractVariables } from '@/lib/prompt-utils';
import { useToast } from '@/app/providers';

interface Prompt {
  id: number;
  title: string;
  content: string;
  description: string | null;
  isFavorite: boolean;
  copyCount: number;
  category: { id: number; name: string } | null;
  tags: { tag: { name: string } }[];
}

interface PromptCardProps {
  prompt: Prompt;
  onEdit: (prompt: Prompt) => void;
  onDelete: (id: number) => void;
  onToggleFavorite: (id: number, current: boolean) => void;
  onOpenVariableCopy: (prompt: Prompt) => void;
}

export default function PromptCard({
  prompt,
  onEdit,
  onDelete,
  onToggleFavorite,
  onOpenVariableCopy,
}: PromptCardProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const variables = extractVariables(prompt.content);
  const hasVariables = variables.length > 0;

  const handleCopyClick = async () => {
    if (hasVariables) {
      onOpenVariableCopy(prompt);
      return;
    }

    try {
      await navigator.clipboard.writeText(prompt.content);
      setCopied(true);
      toast('提示词已复制！');
      
      // Update Copy count on DB
      await fetch(`/api/prompts/${prompt.id}/copy`, { method: 'POST' });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast('复制失败', 'error');
    }
  };

  return (
    <div className="glass-card hover:border-[#14B8A6] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-lg duration-200 relative group">
      {/* Favorite Button */}
      <button
        onClick={() => onToggleFavorite(prompt.id, prompt.isFavorite)}
        className="absolute top-4 right-4 text-lg hover:scale-125 transition-all cursor-pointer"
      >
        {prompt.isFavorite ? '⭐️' : '☆'}
      </button>

      {/* Content Area */}
      <div className="space-y-2 pr-6">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-[#134E4A] text-lg">{prompt.title}</h4>
          {prompt.category && (
            <span className="text-[10px] font-bold bg-teal-100 text-[#0d9488] px-2 py-0.5 rounded">
              {prompt.category.name}
            </span>
          )}
        </div>

        {prompt.description ? (
          <p className="text-sm text-teal-800/70 line-clamp-3 leading-relaxed">
            {prompt.description}
          </p>
        ) : (
          <p className="text-xs text-teal-900/40 italic">暂无描述</p>
        )}

        {/* Tags */}
        {prompt.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {prompt.tags.map((pt) => (
              <span
                key={pt.tag.name}
                className="text-[10px] font-semibold bg-white border border-teal-100 text-teal-700 px-1.5 py-0.5 rounded"
              >
                #{pt.tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions row */}
      <div className="flex items-center justify-between border-t border-teal-50/50 pt-3 mt-auto">
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(prompt)}
            className="text-xs font-semibold text-[#0d9488] hover:text-[#14b8a6] cursor-pointer"
          >
            编辑
          </button>
          <button
            onClick={() => onDelete(prompt.id)}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            删除
          </button>
        </div>

        <button
          onClick={handleCopyClick}
          className={`cursor-pointer px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 border ${
            copied
              ? 'bg-[#0D9488] border-[#0D9488] text-white'
              : 'bg-[#F97316] border-[#F97316] hover:bg-[#EA580C] text-white'
          }`}
        >
          {copied ? '✓ 已复制' : hasVariables ? '💬 填充复制' : '📋 一键复制'}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: Commit**

Run:
```bash
git add src/components/copy-dialog.tsx src/components/prompt-card.tsx
git commit -m "feat: implement dynamic variables copy dialog and prompt card components"
```

---

### Task 11: Prompt Form & CRUD Dialogs

**Files:**
- Create: `src/components/prompt-form.tsx`

- [ ] **Step 1: Create Prompt Input Form Drawer Component**

Create `src/components/prompt-form.tsx`:
```tsx
'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/app/providers';

interface Category {
  id: number;
  name: string;
}

interface Prompt {
  id: number;
  title: string;
  content: string;
  description: string | null;
  categoryId: number | null;
  tags: { tag: { name: string } }[];
}

interface PromptFormProps {
  prompt: Prompt | null; // Null means create new
  categories: Category[];
  onClose: () => void;
  onSubmitSuccess: () => void;
}

export default function PromptForm({ prompt, categories, onClose, onSubmitSuccess }: PromptFormProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setContent(prompt.content);
      setDescription(prompt.description || '');
      setCategoryId(prompt.categoryId ? String(prompt.categoryId) : '');
      setTagsInput(prompt.tags.map((t) => t.tag.name).join(', '));
    } else {
      setTitle('');
      setContent('');
      setDescription('');
      setCategoryId('');
      setTagsInput('');
    }
  }, [prompt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setLoading(true);
    const splitTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title,
      content,
      description,
      categoryId: categoryId ? parseInt(categoryId) : null,
      tags: splitTags,
    };

    try {
      const url = prompt ? `/api/prompts/${prompt.id}` : '/api/prompts';
      const method = prompt ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '保存失败');

      toast(prompt ? '修改成功' : '创建成功');
      onSubmitSuccess();
      onClose();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-white border-l border-teal-100 shadow-2xl flex flex-col animate-slide-in">
      <div className="p-6 border-b border-teal-50 flex items-center justify-between">
        <h3 className="text-lg font-bold text-[#134E4A]">
          {prompt ? '📝 编辑提示词' : '🍋 新增提示词'}
        </h3>
        <button
          onClick={onClose}
          className="text-teal-900/60 hover:text-teal-900 font-bold text-sm cursor-pointer"
        >
          关闭
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Title */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">提示词标题</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如: 智能翻译器"
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm"
            required
          />
        </div>

        {/* Category */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">所属分类</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm"
          >
            <option value="">未分类</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">标签 (逗号分隔)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="例如: 英语, 写作, 精简"
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm"
          />
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">使用描述 / 指南 (复制时不包含)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="记录这个提示词的用法、适用场景等..."
            rows={3}
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm resize-none"
          />
        </div>

        {/* Main content */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">
            提示词核心内容 (支持 {"{{变量}}"})
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="请输入主要提示词内容，可以使用双大括号占位符，如：请将以下内容翻译成{{语言}}: {{内容}}"
            rows={8}
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm resize-y font-mono"
            required
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#0D9488] hover:bg-[#14B8A6] disabled:bg-teal-200 text-white font-bold rounded-xl cursor-pointer shadow-md transition-all active:scale-95 flex items-center justify-center"
        >
          {loading ? '正在保存...' : '确认保存 🍋'}
        </button>
      </form>
    </div>
  );
}
```

- [ ] **Step 2: Commit**

Run:
```bash
git add src/components/prompt-form.tsx
git commit -m "feat: implement prompt insert/edit drawer form component"
```

---

### Task 12: Dashboard Container Integration

**Files:**
- Create: `src/app/page.tsx`

- [ ] **Step 1: Implement Dashboard Page**

Create `src/app/page.tsx` linking sidebar, search filters, cards list, and popups:
```tsx
'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import PromptCard from '@/components/prompt-card';
import PromptForm from '@/components/prompt-form';
import CopyDialog from '@/components/copy-dialog';
import { useToast } from '@/app/providers';

export default function Dashboard() {
  const { toast } = useToast();
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [prompts, setPrompts] = useState([]);

  // States for query filters
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  // Popup triggers
  const [editingPrompt, setEditingPrompt] = useState<any | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [copyingPrompt, setCopyingPrompt] = useState<any | null>(null);

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch (e) {}
  };

  const fetchTags = async () => {
    try {
      const res = await fetch('/api/tags');
      if (res.ok) setTags(await res.json());
    } catch (e) {}
  };

  const fetchPrompts = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      
      if (activeCategory === 'favorite') {
        // HANDLED IN UI or handled backend parameters
        // Let's use simple logic, activeCategory favorite handles star triggers in frontend or backend
      } else if (activeCategory) {
        params.append('category', activeCategory);
      }
      
      if (activeTags.length > 0) {
        params.append('tags', activeTags.join(','));
      }
      
      params.append('sort', sort);

      const res = await fetch(`/api/prompts?${params.toString()}`);
      if (res.ok) {
        let list = await res.json();
        // Client side filtering for favorite is cleaner to support state combination
        if (activeCategory === 'favorite') {
          list = list.filter((p: any) => p.isFavorite);
        }
        setPrompts(list);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, []);

  useEffect(() => {
    fetchPrompts();
  }, [activeCategory, activeTags, search, sort]);

  const toggleTag = (tagName: string) => {
    setActiveTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName]
    );
  };

  const handleToggleFavorite = async (id: number, current: boolean) => {
    try {
      const res = await fetch(`/api/prompts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !current }),
      });
      if (res.ok) {
        fetchPrompts();
        toast(!current ? '已标记收藏' : '已取消收藏');
      }
    } catch (e) {}
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个提示词吗？')) return;
    try {
      const res = await fetch(`/api/prompts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast('提示词已删除');
        fetchPrompts();
        fetchCategories();
        fetchTags();
      }
    } catch (e) {}
  };

  return (
    <div className="flex h-screen bg-[#F0FDFA] font-sans text-[#134E4A] overflow-hidden">
      <Sidebar
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        activeTags={activeTags}
        toggleTag={toggleTag}
        categories={categories}
        tags={tags}
        refreshCategories={fetchCategories}
      />

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Search bar & Create action */}
        <header className="p-6 border-b border-teal-100 bg-white/40 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-600">🔍</span>
            <input
              type="text"
              placeholder="搜索提示词标题、内容、使用说明..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl border border-teal-100 bg-white/90 outline-none text-sm focus:ring-2 focus:ring-teal-100 focus:border-[#0D9488] shadow-sm transition-all"
            />
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="cursor-pointer bg-[#0D9488] hover:bg-[#14B8A6] text-white px-5 py-3 rounded-2xl text-sm font-bold shadow-md transition-all active:scale-95 flex items-center gap-2"
          >
            🍋 新增提示词
          </button>
        </header>

        {/* Toolbar & Grid wrapper */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#134E4A]/60">
              共找到 {prompts.length} 个提示词
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#134E4A]/60 font-semibold">排序规则:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 bg-white border border-teal-100 rounded-xl text-xs outline-none focus:border-teal-400 font-semibold cursor-pointer text-[#134E4A]"
              >
                <option value="newest">最新添加</option>
                <option value="popular">最常用</option>
                <option value="alpha">首字母</option>
              </select>
            </div>
          </div>

          {prompts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {prompts.map((prompt: any) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onEdit={setEditingPrompt}
                  onDelete={handleDelete}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenVariableCopy={setCopyingPrompt}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <span className="text-5xl">🌱</span>
              <p className="font-bold text-teal-800">提示词花园空空如也</p>
              <p className="text-xs text-teal-900/60">快去新建你的第一个柠檬提示词吧！</p>
            </div>
          )}
        </div>
      </main>

      {/* Popups & Drawers */}
      {(showCreate || editingPrompt) && (
        <PromptForm
          prompt={editingPrompt}
          categories={categories}
          onClose={() => {
            setShowCreate(false);
            setEditingPrompt(null);
          }}
          onSubmitSuccess={() => {
            fetchPrompts();
            fetchCategories();
            fetchTags();
          }}
        />
      )}

      {copyingPrompt && (
        <CopyDialog
          prompt={copyingPrompt}
          onClose={() => setCopyingPrompt(null)}
          onCopied={fetchPrompts} // Refresh count ranking
        />
      )}
    </div>
  );
}
```

- [ ] **Step 2: Commit**

Run:
```bash
git add src/app/page.tsx
git commit -m "feat: integrate main dashboard interface matching Lemon Prompt layout"
```

---

### Task 13: Build Verification & Docker Deployment Setup

**Files:**
- Create: `Dockerfile`
- Create: `docker-compose.yml`

- [ ] **Step 1: Configure Standalone Build in next.config.ts**

Modify `next.config.ts` (or `next.config.js` depending on next version generated) to optimize Docker size:
```typescript
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: 'standalone',
};

export default nextConfig;
```

- [ ] **Step 2: Write Dockerfile**

Create `Dockerfile` in the root of the project:
```dockerfile
# Stage 1: Build dependency environment
FROM node:20-alpine AS base
WORKDIR /app

RUN apk add --no-cache libc6-compat
COPY package.json package-lock.json ./
RUN npm ci

# Stage 2: Build code
FROM base AS builder
WORKDIR /app
COPY --from=base /app/node_modules ./node_modules
COPY . .

# Generate Prisma Client & Build Standalone Bundle
RUN npx prisma generate
RUN npm run build

# Stage 3: Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

RUN addgroup --system --gid 1001 nodejs
RUN adduser --system --uid 1001 nextjs

COPY --from=builder /app/public ./public
COPY --from=builder /app/prisma ./prisma

# Automatically leverage output traces to reduce image size
# https://nextjs.org/docs/advanced-features/output-file-tracing
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

USER nextjs

EXPOSE 3000

# Start command running SQLite schema migration check before launch
CMD ["sh", "-c", "npx prisma db push && node server.js"]
```

- [ ] **Step 3: Write docker-compose.yml**

Create `docker-compose.yml`:
```yaml
version: '3.8'

services:
  lemon-prompt:
    build: .
    container_name: lemon-prompt
    ports:
      - "3000:3000"
    environment:
      - DATABASE_URL=file:/app/prisma/dev.db
      - ADMIN_PASSWORD=lemon
      - JWT_SECRET=lemon-prompt-super-secret-key-at-least-32-chars-long
    volumes:
      # Map database folder outside container for persistence
      - ./data:/app/prisma
    restart: always
```

- [ ] **Step 4: Verify production builds**

Run: `npm run build`
Expected: Next.js standalone build succeeds.

- [ ] **Step 5: Commit**

Run:
```bash
git add next.config.ts Dockerfile docker-compose.yml
git commit -m "deploy: add standalone Dockerfile and docker-compose configurations"
```
