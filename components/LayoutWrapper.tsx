'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils';

export function LayoutWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  // Only the main meal plan screen gets full width
  const isMealPlan = pathname === '/plan';

  return (
    <div className={cn("px-6 py-8", isMealPlan ? "w-full" : "max-w-7xl mx-auto")}>
      {children}
    </div>
  );
}
