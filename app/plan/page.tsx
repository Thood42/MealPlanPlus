'use client';

import React, { useEffect, useState } from 'react';
import { WeeklyCalendar, DraggableRecipe } from '@/components/calendar/WeeklyCalendar';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { Search, ArrowLeft } from 'lucide-react';

interface RecipeItem {
  id: string;
  title: string;
  imageUrl: string | null;
}

export default function PlanPage() {
  const [recipes, setRecipes] = useState<RecipeItem[]>([]);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetch('/MealPlanPlus/api/recipes').then(r => r.json()).then(setRecipes).catch(console.error);
  }, []);

  const filtered = search
    ? recipes.filter(r => r.title.toLowerCase().includes(search.toLowerCase()))
    : recipes;

  const sidePanel = (
    <div className="space-y-3">
      <h3 className="font-semibold text-foreground text-sm">Recipe Library</h3>
      <div className="relative">
        <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
        <Input value={search} onChange={e => setSearch(e.target.value)}
          placeholder="Search..." className="pl-8 h-8 text-xs" />
      </div>
      <div className="space-y-1.5 max-h-[calc(100vh-180px)] overflow-y-auto pr-1">
        {filtered.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-4">No recipes found</p>
        ) : (
          filtered.map(recipe => (
            <DraggableRecipe key={recipe.id} id={recipe.id} title={recipe.title} imageUrl={recipe.imageUrl} />
          ))
        )}
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-[-10px]">
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground -ml-2">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
          </Button>
        </Link>
      </div>
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Meal Plan</h1>
        <p className="text-muted-foreground mt-1">Drag recipes from the sidebar onto the calendar</p>
      </div>
      <WeeklyCalendar sidePanel={sidePanel} />
    </div>
  );
}
