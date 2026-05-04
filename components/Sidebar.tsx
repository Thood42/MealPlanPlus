'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';
import { Home, BookOpen, CalendarDays, ShoppingCart, Settings, ChefHat } from 'lucide-react';

const navItems = [
  { href: '/', label: 'Dashboard', icon: Home },
  { href: '/recipes', label: 'Recipes', icon: BookOpen },
  { href: '/plan', label: 'Meal Plan', icon: CalendarDays },
  { href: '/plan/shopping-list', label: 'Shopping List', icon: ShoppingCart },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const themes = [
  { id: 'default', name: 'Emerald', color: '#059669' },
  { id: 'ocean', name: 'Ocean', color: '#3b82f6' },
  { id: 'rose', name: 'Rose', color: '#e11d48' },
  { id: 'violet', name: 'Violet', color: '#8b5cf6' },
  { id: 'sunset', name: 'Sunset', color: '#f97316' },
];

export function Sidebar() {
  const pathname = usePathname();
  const [currentTheme, setCurrentTheme] = useState('default');

  useEffect(() => {
    const savedTheme = localStorage.getItem('theme') || 'default';
    setCurrentTheme(savedTheme);
    if (savedTheme === 'default') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', savedTheme);
    }
  }, []);

  const changeTheme = (theme: string) => {
    setCurrentTheme(theme);
    localStorage.setItem('theme', theme);
    if (theme === 'default') {
      document.documentElement.removeAttribute('data-theme');
    } else {
      document.documentElement.setAttribute('data-theme', theme);
    }
  };

  const activePath = navItems.reduce((acc, curr) => {
    if ((pathname === curr.href || pathname.startsWith(curr.href + '/')) && curr.href.length > acc.length) {
      return curr.href;
    }
    return acc;
  }, '/');

  return (
    <aside className="fixed left-0 top-0 h-screen w-64 bg-card/50 backdrop-blur-xl border-r border-border/50 flex flex-col z-40">
      <div className="p-6 flex items-center gap-3">
        <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-primary/60 flex items-center justify-center shadow-lg shadow-primary/25">
          <ChefHat className="h-5 w-5 text-primary-foreground" />
        </div>
        <div>
          <h1 className="font-bold text-lg text-foreground tracking-tight">MealPlan+</h1>
          <p className="text-xs text-muted-foreground">Your recipe hub</p>
        </div>
      </div>
      <nav className="flex-1 px-3 space-y-1">
        {navItems.map((item) => {
          const isActive = activePath === item.href;
          return (
            <Link key={item.href} href={item.href}
              className={cn(
                'flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all duration-200',
                isActive
                  ? 'bg-primary/10 text-primary shadow-sm'
                  : 'text-muted-foreground hover:text-foreground hover:bg-accent/50'
              )}>
              <item.icon className={cn('h-4 w-4', isActive && 'text-primary')} />
              {item.label}
              {isActive && <div className="ml-auto h-1.5 w-1.5 rounded-full bg-primary" />}
            </Link>
          );
        })}
      </nav>
      <div className="p-4 mx-3 mb-4 rounded-xl bg-gradient-to-br from-primary/5 to-accent/5 border border-border/30">
        <p className="text-xs text-muted-foreground mb-4">
          Choose a theme
        </p>
        <div className="flex items-center justify-between gap-1">
          {themes.map((theme) => (
            <button
              key={theme.id}
              onClick={() => changeTheme(theme.id)}
              className={cn(
                "w-6 h-6 rounded-full border-2 transition-all duration-200",
                currentTheme === theme.id ? "border-foreground scale-110" : "border-transparent hover:scale-110"
              )}
              style={{ backgroundColor: theme.color }}
              title={theme.name}
            />
          ))}
        </div>
      </div>
    </aside>
  );
}
