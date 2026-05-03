'use client';

import React, { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Trash2, ExternalLink, GripVertical, Users, Pencil } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/toast';

interface RecipeCardProps {
  recipe: {
    id: string;
    title: string;
    description: string | null;
    imageUrl: string | null;
    sourceUrl: string | null;
    servingsRaw: string | null;
    servingsCount: number | null;
    tags: { id: string; name: string }[];
    ingredients: { id: string; name: string }[];
    createdAt: string;
  };
  viewMode?: 'grid' | 'list';
  draggable?: boolean;
  onDelete?: (id: string) => void;
}

export function RecipeCard({ recipe, viewMode = 'grid', draggable = false, onDelete }: RecipeCardProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!onDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(`/api/recipes?id=${recipe.id}`, { method: 'DELETE' });
      if (res.ok) {
        onDelete(recipe.id);
        toast(`"${recipe.title}" deleted`, 'success');
      } else {
        toast('Failed to delete recipe', 'error');
      }
    } catch {
      toast('Failed to delete recipe', 'error');
    } finally {
      setIsDeleting(false);
    }
  };

  if (viewMode === 'list') {
    return (
      <Card className="group animate-fade-in hover:border-primary/30">
        <CardContent className="p-4">
          <div className="flex items-center gap-4">
            {draggable && (
              <GripVertical className="h-5 w-5 text-muted-foreground cursor-grab shrink-0" />
            )}
            {recipe.imageUrl && (
              <div className="relative h-16 w-16 rounded-lg overflow-hidden shrink-0">
                <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover" />
              </div>
            )}
            <div className="flex-1 min-w-0">
              <Link href={`/recipes/${recipe.id}`} className="hover:underline">
                <h3 className="font-semibold text-foreground truncate">{recipe.title}</h3>
              </Link>
              {recipe.description && (
                <p className="text-sm text-muted-foreground line-clamp-1 mt-0.5">{recipe.description}</p>
              )}
              <div className="flex items-center gap-2 mt-1.5">
                {recipe.servingsCount && (
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="h-3 w-3" />{recipe.servingsCount} servings
                  </span>
                )}
                {recipe.ingredients.length > 0 && (
                  <span className="text-xs text-muted-foreground">{recipe.ingredients.length} ingredients</span>
                )}
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              {recipe.tags.slice(0, 2).map((tag) => (
                <Badge key={tag.id} variant="secondary">{tag.name}</Badge>
              ))}
              {recipe.sourceUrl && (
                <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <ExternalLink className="h-4 w-4" />
                  </Button>
                </a>
              )}
              <Link href={`/recipes/${recipe.id}/edit`} onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-8 w-8">
                  <Pencil className="h-4 w-4" />
                </Button>
              </Link>
              {onDelete && (
                <Button
                  variant="ghost" size="icon"
                  className="h-8 w-8 text-destructive/70 hover:text-destructive"
                  onClick={handleDelete} disabled={isDeleting}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="group animate-fade-in overflow-hidden hover:border-primary/30 flex flex-col">
      {recipe.imageUrl ? (
        <div className="relative h-48 overflow-hidden">
          <img
            src={recipe.imageUrl} alt={recipe.title}
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
          {draggable && (
            <div className="absolute top-2 left-2 p-1.5 rounded-lg bg-black/40 backdrop-blur-sm cursor-grab">
              <GripVertical className="h-4 w-4 text-white" />
            </div>
          )}
          <div className="absolute bottom-2 left-2 flex gap-1.5">
            {recipe.tags.slice(0, 3).map((tag) => (
              <Badge key={tag.id} className="bg-white/20 text-white border-white/30 backdrop-blur-sm">{tag.name}</Badge>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative h-48 bg-gradient-to-br from-primary/20 via-primary/10 to-accent/20 flex items-center justify-center">
          <span className="text-4xl">🍽️</span>
          {draggable && (
            <div className="absolute top-2 left-2 p-1.5 rounded-lg bg-black/20 backdrop-blur-sm cursor-grab">
              <GripVertical className="h-4 w-4 text-foreground" />
            </div>
          )}
        </div>
      )}
      <CardContent className="p-4 flex-1 flex flex-col">
        <Link href={`/recipes/${recipe.id}`} className="hover:underline">
          <h3 className="font-semibold text-foreground line-clamp-2">{recipe.title}</h3>
        </Link>
        {recipe.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mt-1.5">{recipe.description}</p>
        )}
        <div className="flex items-center justify-between mt-auto pt-3">
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            {recipe.servingsCount && (
              <span className="flex items-center gap-1">
                <Users className="h-3.5 w-3.5" />{recipe.servingsCount}
              </span>
            )}
            <span>{recipe.ingredients.length} ingredients</span>
          </div>
          <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
            {recipe.sourceUrl && (
              <a href={recipe.sourceUrl} target="_blank" rel="noopener noreferrer" onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="icon" className="h-7 w-7">
                  <ExternalLink className="h-3.5 w-3.5" />
                </Button>
              </a>
            )}
            <Link href={`/recipes/${recipe.id}/edit`} onClick={(e) => e.stopPropagation()}>
              <Button variant="ghost" size="icon" className="h-7 w-7">
                <Pencil className="h-3.5 w-3.5" />
              </Button>
            </Link>
            {onDelete && (
              <Button
                variant="ghost" size="icon"
                className="h-7 w-7 text-destructive/70 hover:text-destructive"
                onClick={handleDelete} disabled={isDeleting}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
