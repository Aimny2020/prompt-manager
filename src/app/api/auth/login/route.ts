import { NextRequest, NextResponse } from 'next/server';
import { hashPassword, verifyPassword, signJWT } from '@/lib/auth';

export async function POST(request: NextRequest) {
  try {
    const { password } = await request.json();
    const configPassword = process.env.ADMIN_PASSWORD || 'lemon';

    const configHashed = hashPassword(configPassword);
    
    if (!verifyPassword(password, configHashed)) {
      return NextResponse.json({ error: '密码错误' }, { status: 401 });
    }

    const token = await signJWT({ user: 'admin' });
    const response = NextResponse.json({ success: true });
    
    // Check if the request is over HTTPS
    const isHttps = request.nextUrl.protocol === 'https:' || request.headers.get('x-forwarded-proto') === 'https';

    response.cookies.set({
      name: 'lemon_prompt_token',
      value: token,
      httpOnly: true,
      secure: isHttps,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7,
      path: '/',
    });

    return response;
  } catch (error) {
    return NextResponse.json({ error: '系统内部错误' }, { status: 500 });
  }
}
