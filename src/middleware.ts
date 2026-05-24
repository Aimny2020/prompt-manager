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
