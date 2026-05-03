'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Printer, Copy, Check, ShoppingCart, ArrowLeft, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { format, startOfWeek, addDays } from 'date-fns';
import { quantityToFraction } from '@/lib/ingredient-parser';

interface AggregatedIngredient {
  name: string;
  quantity: number | null;
  unit: string | null;
}

export default function ShoppingListPage() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [ingredients, setIngredients] = useState<AggregatedIngredient[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const fetchList = async () => {
      setIsLoading(true);
      try {
        const start = format(weekStart, 'yyyy-MM-dd');
        const end = format(addDays(weekStart, 6), 'yyyy-MM-dd');
        const res = await fetch(`/api/meal-slots?start=${start}&end=${end}`);
        if (!res.ok) return;
        const slots = await res.json();

        // Aggregate ingredients
        const map = new Map<string, AggregatedIngredient>();
        for (const slot of slots) {
          for (const ing of slot.recipe.ingredients) {
            const key = `${ing.name.toLowerCase()}::${ing.unit || ''}`;
            const existing = map.get(key);
            if (existing) {
              if (existing.quantity !== null && ing.quantityPortion !== null) {
                existing.quantity += ing.quantityPortion;
              }
            } else {
              map.set(key, { name: ing.name, quantity: ing.quantityPortion, unit: ing.unit });
            }
          }
        }
        setIngredients(Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)));
      } finally { setIsLoading(false); }
    };
    fetchList();
  }, [weekStart]);

  const toggle = (name: string) => {
    const next = new Set(checked);
    if (next.has(name)) next.delete(name); else next.add(name);
    setChecked(next);
  };

  const handleCopy = () => {
    const text = ingredients.map(i => {
      const qty = i.quantity ? quantityToFraction(i.quantity) + ' ' : '';
      const unit = i.unit ? i.unit + ' ' : '';
      return `${checked.has(i.name) ? '✓' : '☐'} ${qty}${unit}${i.name}`;
    }).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const weekLabel = `${format(weekStart, 'MMM d')} — ${format(addDays(weekStart, 6), 'MMM d, yyyy')}`;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center gap-3">
        <Link href="/plan"><Button variant="ghost" size="icon"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div className="flex-1">
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Shopping List</h1>
          <p className="text-muted-foreground mt-1">Aggregated ingredients for your meal plan</p>
        </div>
      </div>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium text-foreground">{weekLabel}</span>
          <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={handleCopy}>
            {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
            {copied ? 'Copied!' : 'Copy'}
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Printer className="h-4 w-4 mr-1" />Print
          </Button>
        </div>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            {ingredients.length} items
            {checked.size > 0 && (
              <Badge variant="secondary" className="ml-2">{checked.size} checked</Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading...</div>
          ) : ingredients.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <ShoppingCart className="h-10 w-10 mx-auto mb-2 opacity-20" />
              <p>No meals planned for this week yet</p>
              <Link href="/plan"><Button variant="link" className="mt-2">Plan meals →</Button></Link>
            </div>
          ) : (
            <div className="space-y-0">
              {ingredients.map((ing, i) => (
                <button key={`${ing.name}-${i}`} onClick={() => toggle(ing.name)}
                  className={`flex items-center gap-3 w-full text-left py-2.5 px-2 rounded-lg transition-all
                    ${checked.has(ing.name) ? 'opacity-50' : 'hover:bg-accent/50'}
                    ${i !== ingredients.length - 1 ? 'border-b border-border/20' : ''}`}>
                  <div className={`h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors
                    ${checked.has(ing.name) ? 'bg-primary border-primary' : 'border-border'}`}>
                    {checked.has(ing.name) && <Check className="h-3 w-3 text-primary-foreground" />}
                  </div>
                  <span className={`flex-1 ${checked.has(ing.name) ? 'line-through' : ''}`}>
                    {ing.quantity !== null && (
                      <span className="font-semibold">{quantityToFraction(ing.quantity)} </span>
                    )}
                    {ing.unit && <span>{ing.unit} </span>}
                    {ing.name}
                  </span>
                </button>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
