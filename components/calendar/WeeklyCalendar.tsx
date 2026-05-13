'use client';

import React, { useEffect, useCallback } from 'react';
import { DndContext, DragEndEvent, DragOverlay, DragStartEvent, useDraggable, useDroppable, closestCenter } from '@dnd-kit/core';
import { format } from 'date-fns';
import { useCalendarStore, MealSlot } from '@/store/useCalendarStore';
import { Button } from '@/components/ui/button';
import { ChevronLeft, ChevronRight, CalendarDays, X, ExternalLink } from 'lucide-react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import Link from 'next/link';
import { cn, MEAL_TYPE_LABELS, MEAL_TYPE_COLORS, formatDateShort } from '@/lib/utils';
import { quantityToFraction } from '@/lib/ingredient-parser';

const MEAL_TYPES = ['BREAKFAST', 'LUNCH', 'DINNER', 'SNACK'] as const;

interface WeeklyCalendarProps {
  sidePanel?: React.ReactNode;
}

function useIsDarkMode() {
  const [isDark, setIsDark] = React.useState(false);
  useEffect(() => {
    const check = () => setIsDark(document.documentElement.classList.contains('dark'));
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);
  return isDark;
}

export function WeeklyCalendar({ sidePanel }: WeeklyCalendarProps) {
  const { currentWeekStart, mealSlots, isLoading, goToPreviousWeek, goToNextWeek,
    goToCurrentWeek, setMealSlots, addMealSlot, removeMealSlot, setLoading, getWeekDays, getWeekDateRange } = useCalendarStore();
  const [activeDrag, setActiveDrag] = React.useState<string | null>(null);
  const weekDays = getWeekDays();

  const fetchSlots = useCallback(async () => {
    setLoading(true);
    try {
      const { start, end } = getWeekDateRange();
      const res = await fetch(`/MealPlanPlus/api/meal-slots?start=${start}&end=${end}`);
      if (res.ok) { const data = await res.json(); setMealSlots(data); }
    } finally { setLoading(false); }
  }, [currentWeekStart]);

  useEffect(() => { fetchSlots(); }, [fetchSlots]);

  const handleDragStart = (event: DragStartEvent) => {
    setActiveDrag(event.active.id as string);
  };

  const handleDragEnd = async (event: DragEndEvent) => {
    setActiveDrag(null);
    const { active, over } = event;
    if (!over) return;

    const [dateStr, mealType] = (over.id as string).split('::');
    if (!dateStr || !mealType) return;

    const activeId = active.id as string;

    if (activeId.startsWith('slot::')) {
      // Moving an existing slot
      const [_, slotId] = activeId.split('::');
      try {
        const res = await fetch('/MealPlanPlus/api/meal-slots', {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id: slotId, date: dateStr, mealType }),
        });
        if (res.ok) {
          const updatedSlot = await res.json();
          // Remove old, add new
          removeMealSlot(slotId);
          addMealSlot(updatedSlot);
        }
      } catch (err) { console.error('Failed to move meal slot:', err); }
    } else {
      // Adding a new recipe from sidebar
      const recipeId = activeId;
      try {
        const res = await fetch('/MealPlanPlus/api/meal-slots', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ date: dateStr, mealType, recipeId }),
        });
        if (res.ok) { const slot = await res.json(); addMealSlot(slot); }
      } catch (err) { console.error('Failed to create meal slot:', err); }
    }
  };

  const handleRemoveSlot = async (slotId: string) => {
    removeMealSlot(slotId);
    await fetch(`/MealPlanPlus/api/meal-slots?id=${slotId}`, { method: 'DELETE' });
  };

  const weekLabel = `${format(weekDays[0], 'MMM d')} — ${format(weekDays[6], 'MMM d, yyyy')}`;

  return (
    <DndContext collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="flex gap-6">
        {sidePanel && <div className="w-72 shrink-0">{sidePanel}</div>}
        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Button variant="outline" size="icon" onClick={goToPreviousWeek}><ChevronLeft className="h-4 w-4" /></Button>
              <Button variant="outline" size="icon" onClick={goToNextWeek}><ChevronRight className="h-4 w-4" /></Button>
              <Button variant="ghost" size="sm" onClick={goToCurrentWeek}>
                <CalendarDays className="h-4 w-4 mr-1" /> Today
              </Button>
            </div>
            <h2 className="text-lg font-semibold text-foreground">{weekLabel}</h2>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {weekDays.map((day) => {
              const isToday = format(day, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');
              return (
                <div key={day.toISOString()} className="text-center">
                  <div className={cn(
                    'text-xs font-medium py-2.5 rounded-xl mb-3 transition-all duration-300',
                    isToday 
                      ? 'bg-primary text-primary-foreground shadow-lg shadow-primary/20 scale-105' 
                      : 'text-muted-foreground bg-accent/30'
                  )}>
                    <div className={cn(isToday ? "opacity-90" : "opacity-70")}>{format(day, 'EEE')}</div>
                    <div className="text-lg font-bold tracking-tight">{format(day, 'd')}</div>
                  </div>
                  {MEAL_TYPES.map((mealType) => (
                    <DroppableSlot 
                      key={`${format(day, 'yyyy-MM-dd')}::${mealType}`}
                      id={`${format(day, 'yyyy-MM-dd')}::${mealType}`} 
                      mealType={mealType}
                      slots={mealSlots.filter(s => s.date.startsWith(format(day, 'yyyy-MM-dd')) && s.mealType === mealType)}
                      onRemove={handleRemoveSlot} 
                      isToday={isToday} 
                    />
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </DndContext>
  );
}

function DroppableSlot({ id, mealType, slots, onRemove, isToday }: {
  id: string; mealType: string; slots: MealSlot[]; onRemove: (id: string) => void; isToday?: boolean;
}) {
  const { isOver, setNodeRef } = useDroppable({ id });
  const isDark = useIsDarkMode();

  const getColors = () => {
    const baseRgb = MEAL_TYPE_COLORS[mealType] || '200, 200, 200';
    const parts = baseRgb.split(',').map(Number);
    const amount = isToday ? (isDark ? 40 : -40) : 0;
    const adjusted = parts.map(c => Math.min(255, Math.max(0, c + amount))).join(', ');
    const opacity = isToday ? 0.2 : 0.12;
    const borderOpacity = isToday ? 0.4 : 0.25;

    return {
      bg: `rgba(${adjusted}, ${opacity})`,
      text: `rgb(${adjusted})`,
      border: `rgba(${adjusted}, ${borderOpacity})`
    };
  };

  const colors = getColors();
  const cardBg = isToday 
    ? (isDark ? 'rgba(60, 64, 76, 0.95)' : 'rgba(235, 235, 235, 0.98)')
    : undefined;

  return (
    <div 
      ref={setNodeRef} 
      className={cn(
        'min-h-[105px] rounded-xl border p-1.5 mb-2 transition-all duration-300',
        'border-dashed bg-background/20',
        isOver && 'border-primary bg-primary/10 scale-[1.03] shadow-lg shadow-primary/10 z-10'
      )}
      style={{ 
        borderColor: !isOver ? colors.border : undefined,
        backgroundColor: !isOver ? colors.bg : undefined
      }}
    >
      <div 
        className="text-[10px] mb-1 px-1 transition-all uppercase tracking-widest font-semibold opacity-70"
        style={{ color: colors.text }}
      >
        {MEAL_TYPE_LABELS[mealType]}
      </div>
      {slots.map((slot) => (
        <DraggableSlotMeal key={slot.id} slot={slot} onRemove={onRemove} cardBg={cardBg} />
      ))}
    </div>
  );
}

function DraggableSlotMeal({ slot, onRemove, cardBg }: { slot: MealSlot; onRemove: (id: string) => void; cardBg?: string }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `slot::${slot.id}::${slot.recipe.id}`,
  });
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined;

  return (
    <Dialog>
      <div 
        ref={setNodeRef} 
        style={style} 
        className={cn('group relative mb-0.5', isDragging && 'opacity-50 z-50')}
      >
        <DialogTrigger asChild>
          <button 
            {...listeners} 
            {...attributes}
            title={slot.recipe.title}
            className="w-full text-left shadow-md backdrop-blur-md rounded-lg p-2 text-[11px] font-medium border border-border/40 hover:border-primary/50 hover:opacity-80 transition-all duration-200 cursor-grab active:cursor-grabbing"
            style={{ backgroundColor: cardBg }}
          >
            <span className="line-clamp-2 leading-snug">{slot.recipe.title}</span>
          </button>
        </DialogTrigger>
        <button onClick={(e) => { e.preventDefault(); e.stopPropagation(); onRemove(slot.id); }}
          className="absolute -top-1 -right-1 z-10 h-4 w-4 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
          <X className="h-2.5 w-2.5" />
        </button>
      </div>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex justify-between items-start pr-6">
            {slot.recipe.title}
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          {slot.recipe.imageUrl && (
            <div className="w-full h-48 rounded-md overflow-hidden relative">
              <img src={slot.recipe.imageUrl} alt={slot.recipe.title} className="object-cover w-full h-full" />
            </div>
          )}
          {slot.recipe.ingredients && slot.recipe.ingredients.length > 0 && (
            <div>
              <h4 className="font-medium text-sm mb-2">Ingredients</h4>
              <ul className="text-sm text-muted-foreground space-y-1 max-h-48 overflow-y-auto">
                {slot.recipe.ingredients.map(ing => (
                  <li key={ing.id}>
                    • {ing.quantityTotal !== null ? `${quantityToFraction(ing.quantityTotal)} ` : ''}{ing.unit ? `${ing.unit} ` : ''}{ing.name}
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="pt-2 flex justify-end">
            <Button asChild variant="default" size="sm">
              <Link href={`/recipes/${slot.recipe.id}`} target="_blank">
                <ExternalLink className="h-4 w-4 mr-2" />
                Open Full Recipe
              </Link>
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function DraggableRecipe({ id, title, imageUrl }: { id: string; title: string; imageUrl: string | null }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined;

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}
      onClick={(e) => { e.preventDefault(); e.stopPropagation(); }}
      className={cn('flex items-center gap-2 p-2 rounded-lg border border-border/50 bg-card/80 cursor-grab text-sm transition-all',
        isDragging && 'opacity-50 scale-95', 'hover:border-primary/30 hover:bg-card')}>
      {imageUrl ? (
        <img src={imageUrl} alt={title} className="h-8 w-8 rounded object-cover shrink-0" />
      ) : (
        <div className="h-8 w-8 rounded bg-primary/10 flex items-center justify-center shrink-0 text-xs">🍽️</div>
      )}
      <span className="truncate">{title}</span>
    </div>
  );
}
