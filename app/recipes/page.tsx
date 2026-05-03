'use client';

import React, { useEffect, useState } from 'react';
import { RecipeCard } from '@/components/recipes/RecipeCard';
import { RecipeSearch } from '@/components/recipes/RecipeSearch';
import { QuickAddBar } from '@/components/recipes/QuickAddBar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Plus, ChefHat, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

export default function RecipesPage() {
  const [recipes, setRecipes] = useState<Array<{
    id: string; title: string; description: string | null; imageUrl: string | null;
    sourceUrl: string | null; servingsRaw: string | null; servingsCount: number | null;
    tags: { id: string; name: string }[]; ingredients: { id: string; name: string; quantityTotal: number | null; unit: string | null; group: string | null; }[];
    notes: string | null;
    createdAt: string;
  }>>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const fetchRecipes = async () => {
    setIsLoading(true);
    try {
      const res = await fetch('/MealPlanPlus/api/recipes');
      if (res.ok) setRecipes(await res.json());
    } finally { setIsLoading(false); }
  };

  useEffect(() => { fetchRecipes(); }, []);

  const allTags = [...new Set(recipes.flatMap(r => r.tags.map(t => t.name)))];

  let filtered = recipes;
  if (searchQuery) {
    const q = searchQuery.toLowerCase();
    filtered = filtered.filter(r =>
      r.title.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q) ||
      r.ingredients.some(i => i.name.toLowerCase().includes(q))
    );
  }
  if (selectedTags.length > 0) {
    filtered = filtered.filter(r => selectedTags.every(tag => r.tags.some(t => t.name === tag)));
  }

  const handleDelete = (id: string) => setRecipes(prev => prev.filter(r => r.id !== id));

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3 mb-[-10px]">
        <Link href="/">
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground -ml-2">
            <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
          </Button>
        </Link>
      </div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Recipes</h1>
          <p className="text-muted-foreground mt-1">{recipes.length} recipes in your knowledge base</p>
        </div>
        <Link href="/recipes/new"><Button><Plus className="h-4 w-4 mr-2" />Add Recipe</Button></Link>
      </div>
      <QuickAddBar onRecipeAdded={fetchRecipes} />
      <RecipeSearch searchQuery={searchQuery} onSearchChange={setSearchQuery}
        viewMode={viewMode} onToggleView={() => setViewMode(v => v === 'grid' ? 'list' : 'grid')}
        availableTags={allTags} selectedTags={selectedTags} onTagSelect={setSelectedTags} />
      {isLoading ? (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className={viewMode === 'grid' ? 'h-64' : 'h-20'} />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-muted-foreground">
          <ChefHat className="h-16 w-16 mx-auto mb-4 opacity-20" />
          <h3 className="text-lg font-medium">No recipes found</h3>
          <p className="mt-1">{searchQuery || selectedTags.length ? 'Try adjusting your filters' : 'Paste a recipe URL above or add one manually'}</p>
        </div>
      ) : (
        <div className={viewMode === 'grid' ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : 'space-y-3'}>
          {filtered.map(recipe => (
            <RecipeCard key={recipe.id} recipe={recipe} viewMode={viewMode} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
