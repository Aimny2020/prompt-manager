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
