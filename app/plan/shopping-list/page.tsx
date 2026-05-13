'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Printer, Copy, Check, ShoppingCart, ArrowLeft, ChevronLeft, ChevronRight, Trash2, List, BookOpen, Search } from 'lucide-react';
import Link from 'next/link';
import { format, startOfWeek, addDays } from 'date-fns';
import { quantityToFraction } from '@/lib/ingredient-parser';

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';

interface AggregatedIngredient {
  name: string;
  originalNames: string[];
  quantity: number | null;
  unit: string | null;
  ids: string[];
  shoppingCartAlias: string | null;
}

interface RecipeGroup {
  recipeId: string;
  title: string;
  ingredients: AggregatedIngredient[];
  count: number;
}

export default function ShoppingListPage() {
  const [weekStart, setWeekStart] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [ingredients, setIngredients] = useState<AggregatedIngredient[]>([]);
  const [recipeGroups, setRecipeGroups] = useState<RecipeGroup[]>([]);
  const [checked, setChecked] = useState<Set<string>>(new Set());
  const [deletedItems, setDeletedItems] = useState<Set<string>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<'aggregated' | 'recipe'>('aggregated');
  const [filterMode, setFilterMode] = useState<'all' | 'unchecked' | 'checked'>('all');
  const [multipliers, setMultipliers] = useState<Record<string, number>>({});
  const [searchQuery, setSearchQuery] = useState('');
  const [contextMenu, setContextMenu] = useState<{ x: number, y: number, ing: AggregatedIngredient } | null>(null);
  const [editingAlias, setEditingAlias] = useState<{ ing: AggregatedIngredient, value: string } | null>(null);
  const [multiplierPrompt, setMultiplierPrompt] = useState<AggregatedIngredient | null>(null);
  const [multiplierValue, setMultiplierValue] = useState('1');

  useEffect(() => {
    const closeMenu = () => setContextMenu(null);
    document.addEventListener('click', closeMenu);
    return () => document.removeEventListener('click', closeMenu);
  }, []);

  useEffect(() => {
    const fetchList = async () => {
      setIsLoading(true);
      try {
        const start = format(weekStart, 'yyyy-MM-dd');
        const end = format(addDays(weekStart, 6), 'yyyy-MM-dd');
        const res = await fetch(`/MealPlanPlus/api/meal-slots?start=${start}&end=${end}`);
        if (!res.ok) return;
        const slots = await res.json();

        // Aggregate ingredients
        const map = new Map<string, AggregatedIngredient>();
        const rGroupsMap = new Map<string, { recipeId: string, title: string, ingredients: Map<string, AggregatedIngredient>, count: number }>();

        for (const slot of slots) {
          if (!slot.recipe) continue;
          
          if (!rGroupsMap.has(slot.recipe.id)) {
            rGroupsMap.set(slot.recipe.id, { recipeId: slot.recipe.id, title: slot.recipe.title, ingredients: new Map(), count: 0 });
          }
          const group = rGroupsMap.get(slot.recipe.id)!;
          group.count++;

          for (const ing of slot.recipe.ingredients) {
            if (ing.isAutoAdded === false) continue;
            
            const displayName = ing.shoppingCartAlias || ing.name;
            const key = `${displayName.toLowerCase()}::${ing.unit || ''}`;
            const qty = ing.quantityTotal;
            
            // Global aggregation
            const existing = map.get(key);
            if (existing) {
              if (qty !== null) {
                existing.quantity = (existing.quantity || 0) + qty;
              }
              if (!existing.ids.includes(ing.id)) {
                existing.ids.push(ing.id);
                existing.originalNames.push(ing.name);
              }
            } else {
              map.set(key, { 
                name: displayName, 
                originalNames: [ing.name],
                quantity: qty, 
                unit: ing.unit,
                ids: [ing.id],
                shoppingCartAlias: ing.shoppingCartAlias || null
              });
            }

            // Recipe group aggregation
            const gExisting = group.ingredients.get(key);
            if (gExisting) {
              if (qty !== null) {
                gExisting.quantity = (gExisting.quantity || 0) + qty;
              }
              if (!gExisting.ids.includes(ing.id)) {
                gExisting.ids.push(ing.id);
                gExisting.originalNames.push(ing.name);
              }
            } else {
              group.ingredients.set(key, { 
                name: displayName, 
                originalNames: [ing.name],
                quantity: qty, 
                unit: ing.unit,
                ids: [ing.id],
                shoppingCartAlias: ing.shoppingCartAlias || null
              });
            }
          }
        }
        setIngredients(Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name)));
        setRecipeGroups(Array.from(rGroupsMap.values()).map(g => ({
          recipeId: g.recipeId,
          title: g.title,
          count: g.count,
          ingredients: Array.from(g.ingredients.values()).sort((a, b) => a.name.localeCompare(b.name))
        })));
      } finally { setIsLoading(false); }
    };
    fetchList();
  }, [weekStart]);

  const toggle = (name: string) => {
    const next = new Set(checked);
    if (next.has(name)) next.delete(name); else next.add(name);
    setChecked(next);
  };

  const deleteChecked = () => {
    const nextDeleted = new Set(deletedItems);
    checked.forEach(item => nextDeleted.add(item));
    setDeletedItems(nextDeleted);
    setChecked(new Set()); // clear checked after deleting
  };

  const handleCopy = () => {
    const text = visibleIngredients.map(i => {
      const qty = i.quantity ? quantityToFraction(i.quantity) + ' ' : '';
      const unit = i.unit ? i.unit + ' ' : '';
      return `${checked.has(i.name) ? '✓' : '☐'} ${qty}${unit}${i.name}`;
    }).join('\n');
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const weekLabel = `${format(weekStart, 'MMM d')} — ${format(addDays(weekStart, 6), 'MMM d, yyyy')}`;

  const filterIngredient = (ing: AggregatedIngredient) => {
    if (deletedItems.has(ing.name)) return false;
    if (filterMode === 'checked' && !checked.has(ing.name)) return false;
    if (filterMode === 'unchecked' && checked.has(ing.name)) return false;
    if (searchQuery && !ing.name.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  };

  const visibleIngredients = ingredients.filter(filterIngredient);
  const visibleGroups = recipeGroups.map(g => ({
    ...g,
    ingredients: g.ingredients.filter(filterIngredient)
  })).filter(g => g.ingredients.length > 0);

  const saveAlias = async () => {
    if (!editingAlias) return;
    try {
      await Promise.all(editingAlias.ing.ids.map(id => 
        fetch(`/MealPlanPlus/api/ingredients/${id}`, {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ shoppingCartAlias: editingAlias.value.trim() })
        })
      ));
      setWeekStart(new Date(weekStart)); // trigger refetch
      setEditingAlias(null);
    } catch (e) {
      console.error(e);
    }
  };

  const saveMultiplier = () => {
    if (!multiplierPrompt) return;
    const val = parseFloat(multiplierValue);
    if (!isNaN(val) && val > 0) {
      setMultipliers(prev => ({ ...prev, [multiplierPrompt.name]: val }));
    }
    setMultiplierPrompt(null);
  };

  const IngredientItem = ({ ing, isLast }: { ing: AggregatedIngredient, isLast: boolean }) => {
    const mult = multipliers[ing.name] || 1;
    const displayQty = ing.quantity !== null ? ing.quantity * mult : null;
    return (
      <button 
        onClick={() => toggle(ing.name)}
        onContextMenu={(e) => {
          e.preventDefault();
          setContextMenu({ x: e.clientX, y: e.clientY, ing });
        }}
        className={`flex items-center gap-3 w-full text-left py-2.5 px-2 rounded-lg transition-all
          ${checked.has(ing.name) ? 'opacity-50' : 'hover:bg-accent/50'}
          ${!isLast ? 'border-b border-border/20' : ''}`}>
        <div className={`h-5 w-5 rounded border-2 flex items-center justify-center shrink-0 transition-colors
          ${checked.has(ing.name) ? 'bg-primary border-primary' : 'border-border'}`}>
          {checked.has(ing.name) && <Check className="h-3 w-3 text-primary-foreground" />}
        </div>
        <span className={`flex-1 ${checked.has(ing.name) ? 'line-through' : ''}`}>
          {displayQty !== null && (
            <span className="font-semibold">{quantityToFraction(displayQty)} </span>
          )}
          {ing.unit && <span>{ing.unit} </span>}
          {ing.name}
          {mult !== 1 && <span className="text-xs text-primary ml-2 bg-primary/10 px-1.5 py-0.5 rounded font-medium">x{mult}</span>}
        </span>
      </button>
    );
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-20">
      <style jsx global>{`
        @media print {
          .no-print, button, nav, .flex-row.items-start, .flex.gap-2, select, .flex.bg-muted {
            display: none !important;
          }
          .max-w-3xl {
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .Card {
            border: none !important;
            box-shadow: none !important;
          }
          body {
            background: white !important;
          }
          .line-through {
            display: none !important;
          }
        }
      `}</style>
      <div className="flex flex-col gap-1 mb-2 no-print">
        <div className="flex items-center gap-3">
          <Link href="/">
            <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground -ml-2">
              <ArrowLeft className="h-4 w-4 mr-2" /> Back to Dashboard
            </Button>
          </Link>
        </div>
        <div>
          <h1 className="text-3xl font-bold text-foreground tracking-tight">Shopping List</h1>
          <p className="text-muted-foreground mt-1">Aggregated ingredients for your meal plan</p>
        </div>
      </div>
      
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, -7))}>
            <ChevronLeft className="h-4 w-4" />
          </Button>
          <span className="text-sm font-medium text-foreground whitespace-nowrap">{weekLabel}</span>
          <Button variant="outline" size="icon" onClick={() => setWeekStart(addDays(weekStart, 7))}>
            <ChevronRight className="h-4 w-4" />
          </Button>
        </div>

        <div className="flex items-center gap-2 flex-wrap w-full sm:w-auto">
          <div className="relative flex-1 min-w-[200px] no-print">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input 
              placeholder="Search ingredients..." 
              className="pl-9 h-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          <select 
            className="border border-input bg-background rounded-md px-3 h-9 text-sm no-print"
            value={filterMode}
            onChange={(e) => setFilterMode(e.target.value as any)}
          >
            <option value="all">All Items</option>
            <option value="unchecked">Unchecked Only</option>
            <option value="checked">Checked Only</option>
          </select>
          <div className="flex bg-muted p-1 rounded-md">
            <button onClick={() => setViewMode('aggregated')} className={`px-3 py-1.5 rounded text-sm flex items-center gap-2 ${viewMode === 'aggregated' ? 'bg-background shadow-sm' : ''}`}><List className="w-4 h-4" /> Aggregated</button>
            <button onClick={() => setViewMode('recipe')} className={`px-3 py-1.5 rounded text-sm flex items-center gap-2 ${viewMode === 'recipe' ? 'bg-background shadow-sm' : ''}`}><BookOpen className="w-4 h-4" /> By Recipe</button>
          </div>
        </div>
      </div>

      <div className="flex gap-2">
        <Button variant="outline" size="sm" onClick={handleCopy}>
          {copied ? <Check className="h-4 w-4 mr-1" /> : <Copy className="h-4 w-4 mr-1" />}
          {copied ? 'Copied!' : 'Copy List'}
        </Button>
        <Button variant="outline" size="sm" onClick={() => window.print()}>
          <Printer className="h-4 w-4 mr-1" />Print
        </Button>
        {checked.size > 0 && (
          <Button variant="destructive" size="sm" onClick={deleteChecked}>
            <Trash2 className="h-4 w-4 mr-1" /> Delete Checked ({checked.size})
          </Button>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5 text-primary" />
            {viewMode === 'aggregated' ? visibleIngredients.length : visibleGroups.reduce((acc, g) => acc + g.ingredients.length, 0)} items
            {checked.size > 0 && (
              <Badge variant="secondary" className="ml-2">{checked.size} selected</Badge>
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
          ) : visibleIngredients.length === 0 ? (
             <div className="text-center py-8 text-muted-foreground">
              <p>No ingredients match the current filter.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {viewMode === 'aggregated' && (
                <div className="space-y-0">
                  {visibleIngredients.map((ing, i) => (
                    <IngredientItem key={`agg-${ing.name}-${i}`} ing={ing} isLast={i === visibleIngredients.length - 1} />
                  ))}
                </div>
              )}
              
              {viewMode === 'recipe' && (
                <div className="space-y-6">
                  {visibleGroups.map((group) => (
                    <div key={group.recipeId} className="space-y-2">
                      <h3 className="font-semibold text-lg border-b pb-2 flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-primary" />
                        {group.title} {group.count > 1 && <span className="text-sm font-normal text-muted-foreground">(x{group.count})</span>}
                        <Badge variant="outline" className="ml-auto font-normal">{group.ingredients.length} items</Badge>
                      </h3>
                      <div className="space-y-0">
                        {group.ingredients.map((ing, i) => (
                          <IngredientItem key={`rec-${group.recipeId}-${ing.name}-${i}`} ing={ing} isLast={i === group.ingredients.length - 1} />
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {contextMenu && (
        <div 
          className="fixed z-50 bg-card border border-border shadow-lg rounded-md py-1 min-w-[160px]"
          style={{ top: contextMenu.y, left: contextMenu.x }}
          onClick={(e) => e.stopPropagation()}
        >
          <button 
            className="w-full text-left px-4 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
            onClick={() => {
              setEditingAlias({ ing: contextMenu.ing, value: contextMenu.ing.shoppingCartAlias || contextMenu.ing.name });
              setContextMenu(null);
            }}
          >
            Edit Display Name
          </button>
          <button 
            className="w-full text-left px-4 py-2 text-sm hover:bg-accent hover:text-accent-foreground"
            onClick={() => {
              setMultiplierPrompt(contextMenu.ing);
              setMultiplierValue((multipliers[contextMenu.ing.name] || 1).toString());
              setContextMenu(null);
            }}
          >
            Multiply Amount
          </button>
        </div>
      )}

      <Dialog open={!!editingAlias} onOpenChange={(open) => !open && setEditingAlias(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Shopping Cart Name</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium mb-1 block">Alias Name</label>
            <Input 
              value={editingAlias?.value || ''} 
              onChange={(e) => setEditingAlias(prev => prev ? { ...prev, value: e.target.value } : null)}
              placeholder="e.g. Flour"
              autoFocus
            />
            <p className="text-xs text-muted-foreground mt-2">
              This updates the underlying recipe ingredient to use this name on shopping lists.
              Clear the field to revert to the original name ({editingAlias?.ing.originalNames?.[0]}).
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditingAlias(null)}>Cancel</Button>
            <Button onClick={saveAlias}>Save Changes</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!multiplierPrompt} onOpenChange={(open) => !open && setMultiplierPrompt(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Multiply Amount</DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <label className="text-sm font-medium mb-1 block">Multiplier</label>
            <Input 
              type="number"
              step="0.1"
              min="0.1"
              value={multiplierValue} 
              onChange={(e) => setMultiplierValue(e.target.value)}
              placeholder="1"
              autoFocus
            />
            <p className="text-xs text-muted-foreground mt-2">
              Multiply the amount for this ingredient. (e.g. 2 for double)
            </p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setMultiplierPrompt(null)}>Cancel</Button>
            <Button onClick={saveMultiplier}>Apply Multiplier</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
