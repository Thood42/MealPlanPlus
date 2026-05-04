import { NextRequest, NextResponse } from 'next/server';
import { prisma } from '@/lib/db';

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await request.json();
    
    // Only allow updating specific fields
    const data: Record<string, any> = {};
    if (body.shoppingCartAlias !== undefined) {
      data.shoppingCartAlias = body.shoppingCartAlias === '' ? null : body.shoppingCartAlias;
    }

    if (Object.keys(data).length === 0) {
      return NextResponse.json({ error: 'No valid fields provided' }, { status: 400 });
    }

    const ingredient = await prisma.ingredient.update({
      where: { id },
      data,
    });

    return NextResponse.json(ingredient);
  } catch (error) {
    console.error('Failed to update ingredient:', error);
    return NextResponse.json({ error: 'Failed to update ingredient' }, { status: 500 });
  }
}
