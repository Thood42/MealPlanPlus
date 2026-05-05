'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, X, Loader2, Save, GripVertical, Check, Maximize2, ShoppingCart } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/toast';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { MarkdownViewer } from '@/components/ui/markdown-viewer';

interface RecipeData {
  id: string;
  title: string;
  sourceUrl: string | null;
  description: string | null;
  imageUrl: string | null;
  servingsRaw: string | null;
  servingsCount: number | null;
  notes: string | null;
  ingredients: { id: string; rawText: string; name: string; group: string | null; isAutoAdded: boolean }[];
  tags: { id: string; name: string }[];
}

export default function EditRecipePage({ params }: { params: { id: string } }) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState({
    title: '', sourceUrl: '', description: '', imageUrl: '',
    servingsRaw: '', servingsCount: '', notes: '',
  });
  const [ingredients, setIngredients] = useState<{ rawText: string, group: string, isAutoAdded: boolean }>([{ rawText: '', group: '', isAutoAdded: true }]);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [groupInput, setGroupInput] = useState('');
  const [groups, setGroups] = useState<string[]>([]);
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, index: number } | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);

  useEffect(() => {
    const handleClick = () => setContextMenu(null);
    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, []);

  useEffect(() => {
    const fetchRecipe = async () => {
      try {
        const res = await fetch(`/MealPlanPlus/api/recipes/${params.id}`);
        if (!res.ok) throw new Error('Recipe not found');
        const data: RecipeData = await res.json();
        setForm({
          title: data.title || '',
          sourceUrl: data.sourceUrl || '',
          description: data.description || '',
          imageUrl: data.imageUrl || '',
          servingsRaw: data.servingsRaw || '',
          servingsCount: data.servingsCount?.toString() || '',
          notes: data.notes || '',
        });
        setIngredients(
          data.ingredients.length > 0
            ? data.ingredients.map((i) => ({ rawText: i.rawText, group: i.group || '', isAutoAdded: i.isAutoAdded ?? true }))
            : [{ rawText: '', group: '', isAutoAdded: true }]
        );
        const uniqueGroups = Array.from(new Set(data.ingredients.map(i => i.group).filter(Boolean))) as string[];
        setGroups(uniqueGroups);
        setTags(data.tags.map((t) => t.name));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load recipe');
      } finally {
        setIsLoading(false);
      }
    };
    fetchRecipe();
  }, [params.id]);

  const addIngredient = () => setIngredients([...ingredients, { rawText: '', group: '', isAutoAdded: true }]);
  const removeIngredient = (i: number) => setIngredients(ingredients.filter((_, idx) => idx !== i));
  const updateIngredient = (i: number, field: 'rawText' | 'group' | 'isAutoAdded', val: any) => {
    const updated = [...ingredients]; (updated[i] as any)[field] = val; setIngredients(updated);
  };
  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) { setTags([...tags, t]); setTagInput(''); }
  };
  const addGroup = () => {
    if (groupInput.trim() && !groups.includes(groupInput.trim())) {
      setGroups([...groups, groupInput.trim()]); setGroupInput('');
    }
  };

  const removeGroup = (group: string) => {
    setGroups(groups.filter((g) => g !== group));
    setIngredients(ingredients.map((ing) => (ing.group === group ? { ...ing, group: '' } : ing)));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setIsSubmitting(true);
    setError(null);
    try {
      const res = await fetch(`/MealPlanPlus/api/recipes/${params.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          servingsCount: form.servingsCount ? parseInt(form.servingsCount) : null,
          ingredients: ingredients.filter((i) => i.rawText.trim()),
          tags,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to update recipe');
      }
      toast('Recipe updated successfully!', 'success');
      router.push(`/recipes/${params.id}`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Update failed';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="max-w-2xl mx-auto flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href={`/recipes/${params.id}`}>
          <Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Edit Recipe</h1>
          <p className="text-muted-foreground mt-1">Update recipe details and ingredients</p>
        </div>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive bg-destructive/10 border border-destructive/20 rounded-lg px-4 py-3">
          <X className="h-4 w-4 shrink-0" /> {error}
        </div>
      )}

      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader><CardTitle>Recipe Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
              <Input id="edit-recipe-title" value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Recipe title" required />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Source URL</label>
              <Input value={form.sourceUrl}
                onChange={(e) => setForm({ ...form, sourceUrl: e.target.value })} placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
              <textarea
                className="flex w-full rounded-lg border border-border bg-background/50 backdrop-blur-sm px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[80px] transition-all"
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Brief description..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Image URL</label>
                <Input value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })} placeholder="https://..." />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Servings</label>
                <Input type="number" value={form.servingsCount}
                  onChange={(e) => setForm({ ...form, servingsCount: e.target.value, servingsRaw: `${e.target.value} servings` })}
                  placeholder="e.g. 4" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Tags</label>
              <div className="flex gap-2 mb-2">
                <Input value={tagInput} onChange={(e) => setTagInput(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Add a tag..." />
                <Button type="button" variant="outline" size="sm" onClick={addTag}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tags.map((tag) => (
                  <Badge key={tag} variant="secondary" className="cursor-pointer"
                    onClick={() => setTags(tags.filter((t) => t !== tag))}>
                    {tag} <X className="h-3 w-3 ml-1" />
                  </Badge>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader>
            <CardTitle>Ingredient Groups</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-2 mb-2">
              <Input value={groupInput} onChange={e => setGroupInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addGroup())} placeholder="New group name..." />
              <Button type="button" variant="outline" onClick={addGroup}>Add Group</Button>
            </div>
            <div className="flex flex-wrap gap-3">
              {groups.map(group => (
                <div
                  key={group}
                  className="px-4 py-3 rounded-lg border-2 border-dashed border-muted-foreground/30 hover:border-primary/50 transition-colors bg-muted/20 flex items-center justify-between min-w-[150px]"
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => {
                    e.preventDefault();
                    const indexStr = e.dataTransfer.getData('application/x-ingredient-index');
                    if (indexStr !== '') {
                      updateIngredient(parseInt(indexStr, 10), 'group', group);
                    }
                  }}
                >
                  <span className="font-medium text-sm">{group}</span>
                  <Button type="button" variant="ghost" size="icon" className="h-6 w-6 ml-2" onClick={() => removeGroup(group)}>
                    <X className="h-3 w-3" />
                  </Button>
                </div>
              ))}
              {groups.length === 0 && (
                <p className="text-sm text-muted-foreground italic w-full py-2">No groups created. Add one above to drop ingredients into.</p>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Ingredients</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
              <Plus className="h-3 w-3 mr-1" />Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {ingredients.map((ing, i) => (
              <div 
                key={i} 
                className={`flex gap-2 items-center p-2 border rounded-lg bg-background hover:border-primary/30 transition-colors ${!ing.isAutoAdded ? 'opacity-60 bg-muted/20' : ''}`}
                draggable={focusedIndex !== i}
                onDragStart={(e) => e.dataTransfer.setData('application/x-ingredient-index', i.toString())}
                onContextMenu={(e) => {
                  e.preventDefault();
                  setContextMenu({ x: e.pageX, y: e.pageY, index: i });
                }}
              >
                <GripVertical className="h-4 w-4 text-muted-foreground cursor-grab active:cursor-grabbing" />
                <div className="flex-1 flex flex-col sm:flex-row gap-2 items-start sm:items-center">
                   <Input value={ing.rawText} onChange={(e) => updateIngredient(i, 'rawText', e.target.value)}
                    onFocus={() => setFocusedIndex(i)}
                    onBlur={() => setFocusedIndex(null)}
                    placeholder="e.g. 2½ cups flour" className={`border-none shadow-none focus-visible:ring-0 px-0 ${!ing.isAutoAdded ? 'text-muted-foreground' : ''}`} />
                  {!ing.isAutoAdded && (
                    <Badge variant="outline" className="shrink-0 text-[10px] py-0 h-5 border-dashed">
                      No Shopping List
                    </Badge>
                  )}
                  {ing.group && (
                    <Badge variant="secondary" className="shrink-0 flex items-center gap-1">
                      {ing.group}
                      <X className="h-3 w-3 cursor-pointer hover:text-destructive" onClick={() => updateIngredient(i, 'group', '')} />
                    </Badge>
                  )}
                </div>
                {ingredients.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" className="shrink-0"
                    onClick={() => removeIngredient(i)}><X className="h-4 w-4" /></Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="mt-4">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-foreground">Notes</label>
              <Dialog onOpenChange={(open) => {
                if (!open) {
                  setTimeout(() => {
                    document.body.style.pointerEvents = '';
                    document.body.style.overflow = '';
                    document.body.removeAttribute('data-scroll-locked');
                    document.documentElement.style.pointerEvents = '';
                    document.documentElement.style.overflow = '';
                    document.documentElement.removeAttribute('data-scroll-locked');
                  }, 150);
                }
              }}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm">
                    <Maximize2 className="h-4 w-4 mr-2" /> Edit Notes
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl w-[90vw] h-[85vh] flex flex-col p-6">
                  <DialogHeader>
                    <DialogTitle>Edit Notes</DialogTitle>
                  </DialogHeader>
                  <div className="flex-1 overflow-hidden mt-4">
                    <MarkdownEditor
                      value={form.notes}
                      onChange={(val) => setForm({ ...form, notes: val || '' })}
                      placeholder="Any additional notes... (Markdown supported)"
                      height={500}
                    />
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            {form.notes ? (
              <div className="border border-border/50 rounded-lg p-4 bg-muted/30 max-h-48 overflow-y-auto">
                <MarkdownViewer content={form.notes} />
              </div>
            ) : (
              <p className="text-sm text-muted-foreground italic">No notes added.</p>
            )}
          </CardContent>
        </Card>

        <div className="flex justify-end gap-3 mt-4">
          <Link href={`/recipes/${params.id}`}><Button variant="outline">Cancel</Button></Link>
          <Button type="submit" disabled={isSubmitting || !form.title.trim()}>
            {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Changes
          </Button>
        </div>
      </form>

      {contextMenu && (
        <div 
          className="absolute z-50 bg-popover text-popover-foreground rounded-md border shadow-md min-w-[150px] p-1"
          style={{ top: contextMenu.y, left: contextMenu.x }}
        >
          <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground border-b border-border/50 mb-1">Ingredient Options</div>
          <button
            type="button"
            className="w-full text-left px-2 py-1.5 text-sm hover:bg-muted rounded-sm flex items-center justify-between"
            onClick={(e) => {
              e.stopPropagation();
              updateIngredient(contextMenu.index, 'isAutoAdded', !ingredients[contextMenu.index].isAutoAdded);
              setContextMenu(null);
            }}
          >
            <div className="flex items-center gap-2">
              <ShoppingCart className={`h-3.5 w-3.5 ${ingredients[contextMenu.index].isAutoAdded ? 'text-primary' : 'text-muted-foreground'}`} />
              <span>Add to Shopping List</span>
            </div>
            {ingredients[contextMenu.index].isAutoAdded && <Check className="h-3 w-3" />}
          </button>
          
          <div className="px-2 py-1.5 text-sm font-semibold text-muted-foreground border-t border-border/50 mt-1 mb-1">Assign to Group</div>
          {groups.length === 0 ? (
            <div className="px-2 py-1.5 text-sm italic text-muted-foreground">No groups created</div>
          ) : (
            groups.map(group => (
              <button
                key={group}
                type="button"
                className="w-full text-left px-2 py-1.5 text-sm hover:bg-muted rounded-sm flex items-center justify-between"
                onClick={(e) => {
                  e.stopPropagation();
                  updateIngredient(contextMenu.index, 'group', group);
                  setContextMenu(null);
                }}
              >
                {group}
                {ingredients[contextMenu.index]?.group === group && <Check className="h-3 w-3" />}
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
