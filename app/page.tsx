'use client';

import React, { useEffect, useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { QuickAddBar } from '@/components/recipes/QuickAddBar';
import { BookOpen, CalendarDays, ShoppingCart, TrendingUp, ChefHat, Plus } from 'lucide-react';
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
        setStats(prev => ({ ...prev, totalRecipes: recipes.length,
          totalIngredients: recipes.reduce((acc: number, r: { ingredients: unknown[] }) => acc + r.ingredients.length, 0) }));
        setRecentRecipes(recipes.slice(0, 4));
      }
      if (slotsRes.ok) {
        const slots = await slotsRes.json();
        setStats(prev => ({ ...prev, thisWeekMeals: slots.length }));
      }
    } catch (err) { console.error('Dashboard fetch error:', err); }
  };

  useEffect(() => { fetchData(); }, []);

  const statCards = [
    { label: 'Total Recipes', value: stats.totalRecipes, icon: BookOpen, color: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-500/25' },
    { label: 'This Week\'s Meals', value: stats.thisWeekMeals, icon: CalendarDays, color: 'from-violet-500 to-purple-600', shadow: 'shadow-violet-500/25' },
    { label: 'Ingredients Saved', value: stats.totalIngredients, icon: ShoppingCart, color: 'from-amber-500 to-orange-600', shadow: 'shadow-amber-500/25' },
  ];

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground mt-1">Welcome back! Here&apos;s your kitchen overview.</p>
      </div>
      <QuickAddBar onRecipeAdded={fetchData} />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {statCards.map((stat) => (
          <Card key={stat.label} className="overflow-hidden">
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">{stat.label}</p>
                  <p className="text-3xl font-bold text-foreground mt-1">{stat.value}</p>
                </div>
                <div className={`h-12 w-12 rounded-xl bg-gradient-to-br ${stat.color} flex items-center justify-center shadow-lg ${stat.shadow}`}>
                  <stat.icon className="h-6 w-6 text-white" />
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="flex items-center gap-2"><ChefHat className="h-5 w-5 text-primary" />Recent Recipes</CardTitle>
            <Link href="/recipes"><Button variant="ghost" size="sm">View All</Button></Link>
          </CardHeader>
          <CardContent>
            {recentRecipes.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <ChefHat className="h-10 w-10 mx-auto mb-2 opacity-30" />
                <p>No recipes yet. Paste a URL above to get started!</p>
              </div>
            ) : (
              <div className="space-y-3">
                {recentRecipes.map((recipe) => (
                  <Link key={recipe.id} href={`/recipes/${recipe.id}`}
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-accent/50 transition-colors">
                    {recipe.imageUrl ? (
                      <img src={recipe.imageUrl} alt={recipe.title} className="h-12 w-12 rounded-lg object-cover" />
                    ) : (
                      <div className="h-12 w-12 rounded-lg bg-primary/10 flex items-center justify-center">🍽️</div>
                    )}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-sm truncate">{recipe.title}</p>
                      <p className="text-xs text-muted-foreground">{format(new Date(recipe.createdAt), 'MMM d, yyyy')}</p>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2"><TrendingUp className="h-5 w-5 text-primary" />Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <Link href="/recipes/new" className="block">
              <Button variant="outline" className="w-full justify-start gap-3 h-12"><Plus className="h-4 w-4" /> Add Recipe Manually</Button>
            </Link>
            <Link href="/plan" className="block">
              <Button variant="outline" className="w-full justify-start gap-3 h-12"><CalendarDays className="h-4 w-4" /> Plan This Week&apos;s Meals</Button>
            </Link>
            <Link href="/plan/shopping-list" className="block">
              <Button variant="outline" className="w-full justify-start gap-3 h-12"><ShoppingCart className="h-4 w-4" /> Generate Shopping List</Button>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
