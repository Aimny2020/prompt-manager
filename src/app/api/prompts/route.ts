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

    if (search) {
      whereClause.OR = [
        { title: { contains: search } },
        { content: { contains: search } },
        { description: { contains: search } }
      ];
    }

    if (category) {
      whereClause.categoryId = category === 'null' ? null : parseInt(category);
    }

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
    const { title, content, description, categoryId, categoryName, tags = [] } = body;

    if (!title?.trim() || !content?.trim()) {
      return NextResponse.json({ error: '标题与主要内容不能为空' }, { status: 400 });
    }

    let finalCategoryId = categoryId ? parseInt(categoryId) : null;
    if (!finalCategoryId && categoryName?.trim()) {
      const category = await db.category.upsert({
        where: { name: categoryName.trim() },
        update: {},
        create: { name: categoryName.trim() },
      });
      finalCategoryId = category.id;
    }

    const cleanTags = parseTags(tags);

    const prompt = await db.prompt.create({
      data: {
        title: title.trim(),
        content: content.trim(),
        description: description?.trim() || null,
        categoryId: finalCategoryId,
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
