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
