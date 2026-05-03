'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Plus, X, Loader2, Save } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/components/ui/toast';

export default function NewRecipePage() {
  const router = useRouter();
  const { toast } = useToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState({
    title: '', sourceUrl: '', description: '', imageUrl: '',
    servingsRaw: '', servingsCount: '', notes: '',
  });
  const [ingredients, setIngredients] = useState<string[]>(['']);
  const [tagInput, setTagInput] = useState('');
  const [tags, setTags] = useState<string[]>([]);

  const addIngredient = () => setIngredients([...ingredients, '']);
  const removeIngredient = (i: number) => setIngredients(ingredients.filter((_, idx) => idx !== i));
  const updateIngredient = (i: number, val: string) => {
    const updated = [...ingredients]; updated[i] = val; setIngredients(updated);
  };
  const addTag = () => {
    if (tagInput.trim() && !tags.includes(tagInput.trim())) {
      setTags([...tags, tagInput.trim()]); setTagInput('');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim()) return;
    setIsSubmitting(true);
    try {
      const res = await fetch('/MealPlanPlus/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          servingsCount: form.servingsCount ? parseInt(form.servingsCount) : null,
          ingredients: ingredients.filter(i => i.trim()),
          tags,
        }),
      });
      if (res.ok) {
        const recipe = await res.json();
        toast(`"${recipe.title}" saved to your recipe book!`, 'success');
        router.push(`/recipes/${recipe.id}`);
      } else {
        toast('Failed to save recipe', 'error');
      }
    } catch {
      toast('Failed to save recipe', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/recipes"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">New Recipe</h1>
          <p className="text-muted-foreground mt-1">Add a recipe manually to your knowledge base</p>
        </div>
      </div>
      <form onSubmit={handleSubmit}>
        <Card>
          <CardHeader><CardTitle>Recipe Details</CardTitle></CardHeader>
          <CardContent className="space-y-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Title *</label>
              <Input id="recipe-title" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="Recipe title" required />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Source URL</label>
              <Input value={form.sourceUrl} onChange={e => setForm({...form, sourceUrl: e.target.value})} placeholder="https://..." />
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Description</label>
              <textarea className="flex w-full rounded-lg border border-border bg-background/50 backdrop-blur-sm px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[80px] transition-all"
                value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Brief description..." />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Image URL</label>
                <Input value={form.imageUrl} onChange={e => setForm({...form, imageUrl: e.target.value})} placeholder="https://..." />
              </div>
              <div>
                <label className="text-sm font-medium text-foreground mb-1.5 block">Servings</label>
                <Input type="number" value={form.servingsCount} onChange={e => setForm({...form, servingsCount: e.target.value, servingsRaw: `${e.target.value} servings`})} placeholder="e.g. 4" />
              </div>
            </div>
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Tags</label>
              <div className="flex gap-2 mb-2">
                <Input value={tagInput} onChange={e => setTagInput(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addTag())} placeholder="Add a tag..." />
                <Button type="button" variant="outline" size="sm" onClick={addTag}>Add</Button>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tags.map(tag => (
                  <Badge key={tag} variant="secondary" className="cursor-pointer" onClick={() => setTags(tags.filter(t => t !== tag))}>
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
            <Button type="button" variant="outline" size="sm" onClick={addIngredient}><Plus className="h-3 w-3 mr-1" />Add</Button>
          </CardHeader>
          <CardContent className="space-y-2">
            {ingredients.map((ing, i) => (
              <div key={i} className="flex gap-2">
                <Input value={ing} onChange={e => updateIngredient(i, e.target.value)}
                  placeholder={`e.g. 2½ cups flour`} />
                {ingredients.length > 1 && (
                  <Button type="button" variant="ghost" size="icon" onClick={() => removeIngredient(i)}>
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>
            ))}
          </CardContent>
        </Card>
        <Card className="mt-4">
          <CardContent className="p-4">
            <div>
              <label className="text-sm font-medium text-foreground mb-1.5 block">Notes</label>
              <textarea className="flex w-full rounded-lg border border-border bg-background/50 backdrop-blur-sm px-3 py-2 text-sm placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring min-h-[80px] transition-all"
                value={form.notes} onChange={e => setForm({...form, notes: e.target.value})} placeholder="Any additional notes..." />
            </div>
          </CardContent>
        </Card>
        <div className="flex justify-end gap-3 mt-4">
          <Link href="/recipes"><Button variant="outline">Cancel</Button></Link>
          <Button type="submit" disabled={isSubmitting || !form.title.trim()}>
            {isSubmitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Save className="h-4 w-4 mr-2" />}
            Save Recipe
          </Button>
        </div>
      </form>
    </div>
  );
}
