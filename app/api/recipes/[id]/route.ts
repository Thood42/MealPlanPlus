import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';
import { parseIngredientString } from '@/lib/ingredient-parser';

// GET /api/recipes/[id] — get a single recipe
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const recipe = await prisma.recipe.findUnique({
      where: { id: params.id },
      include: { tags: true, ingredients: true },
    });
    if (!recipe) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    }

    // Auto-heal missing groups for older recipes
    if (recipe.groups.length === 0) {
      const discoveredGroups = Array.from(new Set(recipe.ingredients.map(i => i.group).filter(Boolean))) as string[];
      if (discoveredGroups.length > 0) {
        await prisma.recipe.update({
          where: { id: params.id },
          data: { groups: discoveredGroups }
        });
        recipe.groups = discoveredGroups;
      }
    }

    return NextResponse.json(recipe);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch recipe' }, { status: 500 });
  }
}

// PUT /api/recipes/[id] — update a recipe
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json();
    const {
      title, sourceUrl, description, imageUrl,
      servingsRaw, servingsCount, notes,
      ingredients: rawIngredients,
      tags: tagNames,
      groups,
    } = body;

    if (!title) {
      return NextResponse.json({ error: 'Title is required' }, { status: 400 });
    }

    const existing = await prisma.recipe.findUnique({
      where: { id: params.id },
      include: { ingredients: true, tags: true },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Recipe not found' }, { status: 404 });
    }

    const parsedServings = servingsCount ? parseInt(String(servingsCount), 10) || null : null;

    // Parse new ingredients if provided
    let ingredientData;
    if (rawIngredients && Array.isArray(rawIngredients)) {
      const parsedIngredients = rawIngredients
        .filter((raw: any) => (typeof raw === 'string' ? raw.trim() : raw.rawText.trim()))
        .map((raw: any) => {
          const text = typeof raw === 'string' ? raw : raw.rawText;
          const group = typeof raw === 'string' ? null : (raw.group || null);
          const isAutoAdded = typeof raw === 'string' ? true : (raw.isAutoAdded !== false);
          const parsed = parseIngredientString(text, parsedServings);
          return { ...parsed, group, isAutoAdded };
        });

      ingredientData = {
        deleteMany: {},
        create: parsedIngredients.map((ing) => ({
          rawText: ing.rawText,
          name: ing.name,
          quantityTotal: ing.quantityTotal,
          quantityPortion: ing.quantityPortion,
          unit: ing.unit,
          notes: ing.notes,
          group: ing.group,
          isAutoAdded: ing.isAutoAdded ?? true,
        })),
      };
    }

    // Build tag data if provided
    let tagData;
    if (tagNames && Array.isArray(tagNames)) {
      tagData = {
        set: [],
        connectOrCreate: tagNames
          .filter((n: string) => n.trim())
          .map((name: string) => ({
            where: { name },
            create: { name },
          })),
      };
    }

    const recipe = await prisma.recipe.update({
      where: { id: params.id },
      data: {
        title,
        sourceUrl: sourceUrl || null,
        description: description || null,
        imageUrl: imageUrl || null,
        servingsRaw: servingsRaw || null,
        servingsCount: parsedServings,
        notes: notes || null,
        groups: groups || [],
        ...(ingredientData ? { ingredients: ingredientData } : {}),
        ...(tagData ? { tags: tagData } : {}),
      },
      include: { tags: true, ingredients: true },
    });

    return NextResponse.json(recipe);
  } catch (error) {
    console.error('Failed to update recipe:', error);
    return NextResponse.json({ error: 'Failed to update recipe' }, { status: 500 });
  }
}
