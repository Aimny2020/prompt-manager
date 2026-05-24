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
