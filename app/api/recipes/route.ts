import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseIngredientString } from '@/lib/ingredient-parser';

// GET /api/recipes — list all recipes with tags and ingredients
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const tag = searchParams.get('tag') || '';

    const where: Record<string, unknown> = {};
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
        { ingredients: { some: { name: { contains: search, mode: 'insensitive' } } } },
      ];
    }
    if (tag) {
      where.tags = { some: { name: tag } };
    }

    const recipes = await prisma.recipe.findMany({
      where,
      include: { tags: true, ingredients: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(recipes);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch recipes' }, { status: 500 });
  }
}

// POST /api/recipes — create a new recipe (from scrape or manual)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { title, sourceUrl, description, imageUrl, servingsRaw, servingsCount,
      ingredients: rawIngredients, tags: tagNames, notes, groups } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    // Parse ingredients
    const parsedIngredients = (rawIngredients || []).map((raw: any) => {
      const text = typeof raw === 'string' ? raw : raw.rawText;
      const group = typeof raw === 'string' ? null : (raw.group || null);
      const isAutoAdded = typeof raw === 'string' ? true : (raw.isAutoAdded !== false);
      const parsed = parseIngredientString(text, servingsCount || null);
      return { ...parsed, group, isAutoAdded };
    });

    // Create recipe with ingredients and tags
    const recipe = await prisma.recipe.create({
      data: {
        title,
        sourceUrl: sourceUrl || null,
        description: description || null,
        imageUrl: imageUrl || null,
        servingsRaw: servingsRaw || null,
        servingsCount: servingsCount ? parseInt(servingsCount, 10) || null : null,
        notes: notes || null,
        groups: groups || (Array.from(new Set(parsedIngredients.map((i: any) => i.group).filter(Boolean))) as string[]),
        ingredients: {
          create: parsedIngredients.map((ing: any) => ({
            rawText: ing.rawText,
            name: ing.name,
            quantityTotal: ing.quantityTotal,
            quantityPortion: ing.quantityPortion,
            unit: ing.unit,
            notes: ing.notes,
            group: ing.group,
            isAutoAdded: ing.isAutoAdded ?? true,
          })),
        },
        tags: tagNames && tagNames.length > 0 ? {
          connectOrCreate: tagNames.map((name: string) => ({
            where: { name },
            create: { name },
          })),
        } : undefined,
      },
      include: { tags: true, ingredients: true },
    });

    return NextResponse.json(recipe, { status: 201 });
  } catch (error) {
    console.error('Failed to create recipe:', error);
    return NextResponse.json({ error: 'Failed to create recipe' }, { status: 500 });
  }
}

// DELETE /api/recipes?id=... — delete a recipe
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    await prisma.recipe.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete recipe' }, { status: 500 });
  }
}
