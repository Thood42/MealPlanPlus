'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, X, Loader2, Save } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/toast';
import { MarkdownEditor } from '@/components/ui/markdown-editor';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { MarkdownViewer } from '@/components/ui/markdown-viewer';
import { Maximize2 } from 'lucide-react';

interface RecipeData {
  id: string;
  title: string;
  sourceUrl: string | null;
  description: string | null;
  imageUrl: string | null;
  servingsRaw: string | null;
  servingsCount: number | null;
  notes: string | null;
  ingredients: { id: string; rawText: string; name: string; group: string | null }[];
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
  const [ingredients, setIngredients] = useState<{ rawText: string, group: string }>([{ rawText: '', group: '' }]);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);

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
            ? data.ingredients.map((i) => ({ rawText: i.rawText, group: i.group || '' }))
            : [{ rawText: '', group: '' }]
        );
        setTags(data.tags.map((t) => t.name));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load recipe');
      } finally {
        setIsLoading(false);
      }
    };
    fetchRecipe();
  }, [params.id]);

  const addIngredient = () => setIngredients([...ingredients, { rawText: '', group: '' }]);
  const removeIngredient = (i: number) => setIngredients(ingredients.filter((_, idx) => idx !== i));
  const updateIngredient = (i: number, field: 'rawText' | 'group', val: string) => {
    const updated = [...ingredients]; updated[i][field] = val; setIngredients(updated);
  };
  const addTag = () => {
    const t = tagInput.trim();
    if (t && !tags.includes(t)) { setTags([...tags, t]); setTagInput(''); }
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
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Ingredients</CardTitle>
            <Button type="button" variant="outline" size="sm" onClick={addIngredient}>
              <Plus className="h-3 w-3 mr-1" />Add
            </Button>
          </CardHeader>
          <CardContent className="space-y-3">
            {ingredients.map((ing, i) => (
              <div key={i} className="flex gap-2 items-start">
                <div className="grid grid-cols-[1fr,100px] sm:grid-cols-[1fr,150px] gap-2 flex-1">
                  <Input value={ing.rawText} onChange={(e) => updateIngredient(i, 'rawText', e.target.value)}
                    placeholder="e.g. 2½ cups flour" />
                  <Input value={ing.group} onChange={(e) => updateIngredient(i, 'group', e.target.value)}
                    placeholder="Group (e.g. Sauce)" className="text-xs" />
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
    </div>
  );
}
