'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from '@/components/ui/dialog';
import { ArrowLeft, ExternalLink, Users, UtensilsCrossed, Pencil, Trash2, Copy, Loader2, ShoppingCart, X, Plus } from 'lucide-react';
import Link from 'next/link';
import { quantityToFraction } from '@/lib/ingredient-parser';
import { MarkdownViewer } from '@/components/ui/markdown-viewer';

interface Recipe {
  id: string;
  title: string;
  sourceUrl: string | null;
  description: string | null;
  imageUrl: string | null;
  servingsRaw: string | null;
  servingsCount: number | null;
  notes: string | null;
  groups: string[];
  createdAt: string;
  tags: { id: string; name: string }[];
  ingredients: {
    id: string; rawText: string; name: string;
    quantityTotal: number | null; quantityPortion: number | null;
    unit: string | null; notes: string | null; group: string | null;
    isAutoAdded: boolean;
  }[];
}

export default function RecipeDetailPage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [recipe, setRecipe] = useState<Recipe | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [multiplier, setMultiplier] = useState(1);

  useEffect(() => {
    fetch(`/MealPlanPlus/api/recipes/${params.id}`)
      .then((r) => { if (!r.ok) throw new Error('Not found'); return r.json(); })
      .then((data) => {
        setRecipe(data);
      })
      .catch(() => router.push('/recipes'))
      .finally(() => setIsLoading(false));
  }, [params.id, router]);

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fetch(`/MealPlanPlus/api/recipes?id=${params.id}`, { method: 'DELETE' });
      if (res.ok) router.push('/recipes');
    } finally { setIsDeleting(false); }
  };

  const handleDuplicate = async () => {
    if (!recipe) return;
    setIsDuplicating(true);
    try {
      const res = await fetch('/MealPlanPlus/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `${recipe.title} (Copy)`,
          sourceUrl: recipe.sourceUrl,
          description: recipe.description,
          imageUrl: recipe.imageUrl,
          servingsRaw: recipe.servingsRaw,
          servingsCount: recipe.servingsCount,
          notes: recipe.notes,
          ingredients: recipe.ingredients.map((i) => ({ rawText: i.rawText, group: i.group })),
          tags: recipe.tags.map((t) => t.name),
        }),
      });
      if (res.ok) {
        const newRecipe = await res.json();
        router.push(`/recipes/${newRecipe.id}`);
      }
    } finally { setIsDuplicating(false); }
  };

  if (isLoading || !recipe) {
    return (
      <div className="max-w-3xl mx-auto flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/recipes">
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">{recipe.title}</h1>
          <div className="flex items-center gap-3 mt-2">
            {recipe.servingsCount && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground bg-muted/50 px-3 py-1.5 rounded-full border border-border/50">
                <Users className="h-4 w-4" />
                <span>{Math.round(recipe.servingsCount * multiplier)} servings</span>
                <div className="flex items-center gap-1 ml-2 border-l pl-2">
                  <button onClick={() => setMultiplier(prev => parseFloat(Math.max(0.25, prev - 0.25).toFixed(2)))} className="hover:text-primary transition-colors p-0.5">
                    <X className="h-3 w-3 rotate-45" />
                  </button>
                  <span className="text-[10px] font-bold min-w-[2ch] text-center">{multiplier}x</span>
                  <button onClick={() => setMultiplier(prev => parseFloat((prev + 0.25).toFixed(2)))} className="hover:text-primary transition-colors p-0.5">
                    <Plus className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
            {recipe.sourceUrl && (
              <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer"
                className="flex items-center gap-1 text-sm text-primary hover:underline">
                <ExternalLink className="h-4 w-4" />Source
              </a>
            )}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/recipes/${recipe.id}/edit`}>
            <Button variant="outline" size="sm" id="edit-recipe-btn">
              <Pencil className="h-4 w-4 mr-1.5" />Edit
            </Button>
          </Link>
          <Button variant="outline" size="sm" onClick={handleDuplicate} disabled={isDuplicating}
            id="duplicate-recipe-btn">
            {isDuplicating ? <Loader2 className="h-4 w-4 mr-1.5 animate-spin" /> : <Copy className="h-4 w-4 mr-1.5" />}
            Duplicate
          </Button>
          <Button variant="outline" size="sm"
            className="text-destructive hover:text-destructive hover:bg-destructive/10"
            onClick={() => setShowDeleteDialog(true)} id="delete-recipe-btn">
            <Trash2 className="h-4 w-4 mr-1.5" />Delete
          </Button>
        </div>
      </div>

      {recipe.imageUrl && (
        <div className="relative h-72 rounded-xl overflow-hidden">
          <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />
        </div>
      )}

      {recipe.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {recipe.tags.map((tag) => <Badge key={tag.id}>{tag.name}</Badge>)}
        </div>
      )}

      {recipe.description && (
        <Card>
          <CardContent className="p-6">
            <p className="text-muted-foreground">{recipe.description}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <UtensilsCrossed className="h-5 w-5 text-primary" />Ingredients
            <span className="text-sm font-normal text-muted-foreground ml-2">
              ({recipe.ingredients.length} items)
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-6">
            {(() => {
              const ingredientGroups = recipe.ingredients.reduce((acc, ing) => {
                const g = ing.group || '';
                if (!acc[g]) acc[g] = [];
                acc[g].push(ing);
                return acc;
              }, {} as Record<string, typeof recipe.ingredients>);

              const displayOrder = ['', ...recipe.groups.filter(g => g !== '')];
              Object.keys(ingredientGroups).forEach(g => {
                if (!displayOrder.includes(g)) displayOrder.push(g);
              });

              return displayOrder.map(groupName => {
                const groupIngredients = ingredientGroups[groupName];
                if (!groupIngredients || groupIngredients.length === 0) return null;

                return (
                  <div key={groupName || 'ungrouped'}>
                    {groupName && (
                      <h3 className="font-medium text-foreground border-b border-border/40 pb-1 mb-2 uppercase tracking-wider text-xs opacity-70">{groupName}</h3>
                    )}
                    <div className="space-y-0">
                      {groupIngredients.map((ing, i) => (
                        <div key={ing.id}
                          className={`flex items-start gap-3 py-2.5 ${i !== groupIngredients.length - 1 ? 'border-b border-border/30' : ''}`}>
                          <div className="h-2 w-2 rounded-full bg-primary/40 mt-2 shrink-0" />
                          <div className="flex-1">
                            <span className="text-foreground">
                              {ing.quantityTotal !== null && (
                                <span className="font-semibold">{quantityToFraction(ing.quantityTotal * multiplier)} </span>
                              )}
                              {ing.unit && <span>{ing.unit} </span>}
                              {ing.name}
                              {ing.notes && <span className="text-muted-foreground italic"> — {ing.notes}</span>}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              });
            })()}
            {recipe.ingredients.length === 0 && (
              <p className="text-muted-foreground text-sm text-center py-4">
                No ingredients yet.{' '}
                <Link href={`/recipes/${recipe.id}/edit`} className="text-primary hover:underline">
                  Add some →
                </Link>
              </p>
            )}
          </div>
        </CardContent>
      </Card>

      {recipe.notes && (
        <Card>
          <CardHeader><CardTitle>Notes</CardTitle></CardHeader>
          <CardContent>
            <MarkdownViewer content={recipe.notes} />
          </CardContent>
        </Card>
      )}

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Recipe</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete &ldquo;{recipe.title}&rdquo;? This will also remove it
              from any planned meals. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setShowDeleteDialog(false)}>Cancel</Button>
            <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
              {isDeleting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
