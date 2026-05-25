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
    const { title, content, description, categoryId, categoryName, tags = [], isFavorite } = body;

    const promptId = parseInt(id);

    // Prepare update data
    const updateData: any = {};
    if (title !== undefined) updateData.title = title.trim();
    if (content !== undefined) updateData.content = content.trim();
    if (description !== undefined) updateData.description = description?.trim() || null;
    
    let finalCategoryId = categoryId !== undefined ? (categoryId ? parseInt(categoryId) : null) : undefined;
    if (categoryName?.trim()) {
      const category = await db.category.upsert({
        where: { name: categoryName.trim() },
        update: {},
        create: { name: categoryName.trim() },
      });
      finalCategoryId = category.id;
    }
    if (finalCategoryId !== undefined) updateData.categoryId = finalCategoryId;
    if (isFavorite !== undefined) updateData.isFavorite = isFavorite;

    // Validate if title and content are empty strings when provided
    if (title !== undefined && !title.trim()) {
      return NextResponse.json({ error: '标题不能为空' }, { status: 400 });
    }
    if (content !== undefined && !content.trim()) {
      return NextResponse.json({ error: '主要内容不能为空' }, { status: 400 });
    }

    // Handle tag updates if tags are provided
    if (tags !== undefined) {
      const cleanTags = parseTags(tags);
      // Delete existing tag links
      await db.promptTag.deleteMany({
        where: { promptId }
      });

      updateData.tags = {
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
      };
    }

    const updatedPrompt = await db.prompt.update({
      where: { id: promptId },
      data: updateData,
      include: {
        category: true,
        tags: {
          include: { tag: true }
        }
      }
    });

    // Clean up orphaned tags that are no longer associated with any prompt
    await db.tag.deleteMany({
      where: {
        prompts: {
          none: {}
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

    // Clean up orphaned tags that are no longer associated with any prompt
    await db.tag.deleteMany({
      where: {
        prompts: {
          none: {}
        }
      }
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: '删除提示词失败' }, { status: 500 });
  }
}
