'use client';

import React, { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Link2, Loader2, Check, X, ExternalLink } from 'lucide-react';
import { useToast } from '@/components/ui/toast';

interface ScrapedPreview {
  title: string;
  description: string | null;
  imageUrl: string | null;
  servingsRaw: string | null;
  servingsCount: number | null;
  ingredients: string[];
  sourceUrl: string;
}

interface QuickAddBarProps {
  onRecipeAdded?: () => void;
}

export function QuickAddBar({ onRecipeAdded }: QuickAddBarProps) {
  const [url, setUrl] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [preview, setPreview] = useState<ScrapedPreview | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();

  const handleScrape = async () => {
    if (!url.trim()) return;
    setIsLoading(true);
    setError(null);
    setPreview(null);

    try {
      const res = await fetch(`/MealPlanPlus/api/scrape`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to scrape recipe');
      }
      setPreview(await res.json());
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to scrape recipe';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  const handleConfirm = async () => {
    if (!preview) return;
    setIsSaving(true);

    try {
      const res = await fetch('/MealPlanPlus/api/recipes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(preview),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || 'Failed to save recipe');
      }
      setPreview(null);
      setUrl('');
      toast(`"${preview.title}" added to your recipe book!`, 'success');
      onRecipeAdded?.();
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to save recipe';
      setError(msg);
      toast(msg, 'error');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    setPreview(null);
    setError(null);
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Link2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            id="quick-add-url"
            placeholder="Paste a recipe URL to auto-import..."
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && handleScrape()}
            className="pl-10"
          />
        </div>
        <Button id="quick-add-scrape" onClick={handleScrape} disabled={isLoading || !url.trim()}>
          {isLoading ? <><Loader2 className="h-4 w-4 mr-2 animate-spin" />Scraping...</> : 'Import'}
        </Button>
      </div>

      {error && (
        <div className="flex items-center gap-2 text-sm text-destructive animate-fade-in">
          <X className="h-4 w-4" />{error}
        </div>
      )}

      {preview && (
        <Card className="animate-scale-in border-primary/30">
          <CardContent className="p-4">
            <div className="flex gap-4">
              {preview.imageUrl && (
                <div className="relative h-24 w-24 rounded-lg overflow-hidden shrink-0">
                  <img src={preview.imageUrl} alt={preview.title} className="h-full w-full object-cover" />
                </div>
              )}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-foreground">{preview.title}</h3>
                {preview.description && (
                  <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{preview.description}</p>
                )}
                <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                  {preview.servingsCount && <Badge variant="secondary">{preview.servingsCount} servings</Badge>}
                  <span>{preview.ingredients.length} ingredients</span>
                  <a href={preview.sourceUrl} target="_blank" rel="noopener noreferrer"
                    className="flex items-center gap-1 text-primary hover:underline">
                    <ExternalLink className="h-3 w-3" />Source
                  </a>
                </div>
              </div>
              <div className="flex flex-col gap-2 shrink-0">
                <Button id="quick-add-confirm" size="sm" onClick={handleConfirm} disabled={isSaving}>
                  {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4 mr-1" />}
                  Save
                </Button>
                <Button id="quick-add-cancel" variant="outline" size="sm" onClick={handleCancel}>
                  <X className="h-4 w-4 mr-1" />Cancel
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
