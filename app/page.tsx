'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { QuickAddBar } from '@/components/recipes/QuickAddBar';
import { BookOpen, CalendarDays, ShoppingCart, TrendingUp, ChefHat, Plus, Settings, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { format, startOfWeek, addDays } from 'date-fns';

interface Stats {
  totalRecipes: number;
  thisWeekMeals: number;
  totalIngredients: number;
}

export default function DashboardPage() {
  const [stats, setStats] = useState<Stats>({ totalRecipes: 0, thisWeekMeals: 0, totalIngredients: 0 });
  const [recentRecipes, setRecentRecipes] = useState<Array<{ id: string; title: string; imageUrl: string | null; createdAt: string }>>([]);

  const fetchData = async () => {
    try {
      const [recipesRes, slotsRes] = await Promise.all([
        fetch('/MealPlanPlus/api/recipes'),
        fetch(`/MealPlanPlus/api/meal-slots?start=${format(startOfWeek(new Date(), { weekStartsOn: 1 }), 'yyyy-MM-dd')}&end=${format(addDays(startOfWeek(new Date(), { weekStartsOn: 1 }), 6), 'yyyy-MM-dd')}`),
      ]);
      if (recipesRes.ok) {
        const recipes = await recipesRes.json();
        setStats(prev => ({ ...prev, totalRecipes: recipes.length }));
        setRecentRecipes(recipes.slice(0, 4));
      }
      if (slotsRes.ok) {
        const slots = await slotsRes.json();
        
        // Count unique ingredients in this week's slots
        const activeIngredients = new Set();
        slots.forEach((slot: any) => {
          slot.recipe?.ingredients?.forEach((ing: any) => {
            if (ing.isAutoAdded !== false) {
              activeIngredients.add(ing.id);
            }
          });
        });

        setStats(prev => ({ ...prev, thisWeekMeals: slots.length, totalIngredients: activeIngredients.size }));
      }
    } catch (err) { console.error('Dashboard fetch error:', err); }
  };

  useEffect(() => { fetchData(); }, []);

  const navCards = [
    { label: 'Recipes', desc: `${stats.totalRecipes} saved recipes`, icon: BookOpen, href: '/recipes', color: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/25' },
    { label: 'Meal Plan', desc: `${stats.thisWeekMeals} meals this week`, icon: CalendarDays, href: '/plan', color: 'from-violet-500 to-purple-600', shadow: 'shadow-violet-500/25' },
    { label: 'Shopping List', desc: `${stats.totalIngredients} ingredients to buy`, icon: ShoppingCart, href: '/plan/shopping-list', color: 'from-amber-500 to-orange-600', shadow: 'shadow-amber-500/25' },
    { label: 'Settings', desc: 'App preferences', icon: Settings, href: '/settings', color: 'from-blue-500 to-indigo-600', shadow: 'shadow-blue-500/25' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back! Here&apos;s your kitchen overview.</p>
      </div>
      <QuickAddBar onRecipeAdded={fetchData} />
      
      <div>
        <h2 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
          <TrendingUp className="h-5 w-5 text-primary" /> Quick Navigation
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {navCards.map((card) => (
            <Link key={card.label} href={card.href} className="block group">
              <Card className="h-full overflow-hidden border-border/50 hover:border-primary/40 transition-all duration-300 hover:shadow-lg hover:-translate-y-1 bg-gradient-to-br from-card to-card/50">
                <CardContent className="p-6">
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between">
                      <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${card.color} flex items-center justify-center shadow-md ${card.shadow} group-hover:scale-110 transition-transform duration-300`}>
                        <card.icon className="h-6 w-6 text-white" />
                      </div>
                      <ArrowRight className="h-5 w-5 text-muted-foreground/30 group-hover:text-primary transition-colors group-hover:translate-x-1 duration-300" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg text-foreground group-hover:text-primary transition-colors">{card.label}</h3>
                      <p className="text-sm text-muted-foreground mt-1">{card.desc}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </Link>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><ChefHat className="h-5 w-5 text-primary" />Recent Recipes</CardTitle>
            <Link href="/recipes"><Button variant="ghost" size="sm">View All</Button></Link>
          </CardHeader>
          <CardContent>
            {recentRecipes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground bg-muted/20 rounded-xl border border-dashed">
                <ChefHat className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p>No recipes yet. Paste a URL above to get started!</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {recentRecipes.map((recipe) => (
                  <div key={recipe.id} className="relative group">
                    <Link href={`/recipes/${recipe.id}`}
                      className="flex items-center gap-3 p-3 rounded-xl border border-border/50 hover:border-primary/30 hover:bg-accent/30 transition-all">
                      {recipe.imageUrl ? (
                        <div className="relative h-14 w-14 rounded-lg overflow-hidden shrink-0">
                          <img src={recipe.imageUrl} alt={recipe.title} className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300" />
                        </div>
                      ) : (
                        <div className="h-14 w-14 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">🍽️</div>
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm truncate group-hover:text-primary transition-colors">{recipe.title}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{format(new Date(recipe.createdAt), 'MMM d, yyyy')}</p>
                      </div>
                    </Link>
                    <Button 
                      variant="outline" 
                      size="icon" 
                      className="absolute top-2 right-2 h-7 w-7 opacity-0 group-hover:opacity-100 transition-opacity bg-background/80 backdrop-blur-sm"
                      onClick={async (e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        try {
                          const res = await fetch('/MealPlanPlus/api/meal-slots', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ 
                              date: format(new Date(), 'yyyy-MM-dd'), 
                              mealType: 'DINNER', 
                              recipeId: recipe.id 
                            }),
                          });
                          if (res.ok) {
                            fetchData(); // Refresh stats
                            alert(`Added "${recipe.title}" to today's dinner!`);
                          }
                        } catch (err) { console.error(err); }
                      }}
                      title="Add to today's dinner"
                    >
                      <Plus className="h-3.5 w-3.5 text-primary" />
                    </Button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-card to-muted/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">Get Started</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/recipes/new" className="block">
              <Button className="w-full justify-start gap-3 h-12 shadow-sm" variant="default">
                <Plus className="h-4 w-4" /> Add Recipe Manually
              </Button>
            </Link>
            <div className="pt-4 border-t mt-4 space-y-3">
              <p className="text-sm text-muted-foreground px-1">Tip: You can quickly add recipes by pasting a URL from your favorite cooking blog in the search bar above.</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
