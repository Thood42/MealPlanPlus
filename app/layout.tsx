import type { Metadata } from 'next';
import './globals.css';
import { Sidebar } from '@/components/Sidebar';
import { ToastProvider } from '@/components/ui/toast';
import { LayoutWrapper } from '@/components/LayoutWrapper';

export const metadata: Metadata = {
  title: 'MealPlan+ — Your Recipe Hub & Meal Planner',
  description: 'Plan weekly meals, save recipes from anywhere, and auto-generate shopping lists. Your personal kitchen assistant.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-screen bg-mesh">
        <ToastProvider>
          <Sidebar />
          <main className="ml-64 min-h-screen">
            <LayoutWrapper>
              {children}
            </LayoutWrapper>
          </main>
        </ToastProvider>
      </body>
    </html>
  );
}
