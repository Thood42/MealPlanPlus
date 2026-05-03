import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

// GET /api/meal-slots?start=YYYY-MM-DD&end=YYYY-MM-DD
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const start = searchParams.get('start');
    const end = searchParams.get('end');

    const where: Record<string, unknown> = {};
    if (start && end) {
      where.date = {
        gte: new Date(`${start}T00:00:00.000Z`),
        lte: new Date(`${end}T23:59:59.999Z`),
      };
    }

    const slots = await prisma.mealSlot.findMany({
      where,
      include: {
        recipe: {
          include: {
            ingredients: { select: { id: true, name: true, quantityTotal: true, quantityPortion: true, unit: true } },
          },
        },
      },
      orderBy: [{ date: 'asc' }, { mealType: 'asc' }],
    });

    return NextResponse.json(slots);
  } catch (error) {
    return NextResponse.json({ error: 'Failed to fetch meal slots' }, { status: 500 });
  }
}

// POST /api/meal-slots — create a meal slot
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { date, mealType, recipeId } = body;
    if (!date || !mealType || !recipeId) {
      return NextResponse.json({ error: 'date, mealType, and recipeId are required' }, { status: 400 });
    }
    // Upsert — replace if slot already exists for this date+mealType
    const slot = await prisma.mealSlot.upsert({
      where: { date_mealType: { date: new Date(`${date}T12:00:00.000Z`), mealType } },
      update: { recipeId },
      create: { date: new Date(`${date}T12:00:00.000Z`), mealType, recipeId },
      include: {
        recipe: {
          include: {
            ingredients: { select: { id: true, name: true, quantityTotal: true, quantityPortion: true, unit: true } },
          },
        },
      },
    });
    return NextResponse.json(slot, { status: 201 });
  } catch (error) {
    console.error('Failed to create meal slot:', error);
    return NextResponse.json({ error: 'Failed to create meal slot' }, { status: 500 });
  }
}

// DELETE /api/meal-slots?id=...
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'ID required' }, { status: 400 });
    await prisma.mealSlot.delete({ where: { id } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: 'Failed to delete meal slot' }, { status: 500 });
  }
}
