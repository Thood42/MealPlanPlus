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
    const recipeId = active.id as string;
    const [dateStr, mealType] = (over.id as string).split('::');
    if (!dateStr || !mealType) return;

    try {
      const res = await fetch('/MealPlanPlus/api/meal-slots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ date: dateStr, mealType, recipeId }),
      });
      if (res.ok) { const slot = await res.json(); addMealSlot(slot); }
    } catch (err) { console.error('Failed to create meal slot:', err); }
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
  return (
    <div ref={setNodeRef} className={cn(
      'min-h-[105px] rounded-xl border p-1.5 mb-2 transition-all duration-300',
      'border-dashed border-border/40 hover:border-border/80 bg-background/20',
      isOver && 'border-primary bg-primary/10 scale-[1.03] shadow-lg shadow-primary/10 z-10',
      !isOver && MEAL_TYPE_COLORS[mealType]?.split(' ')[0]
    )}>
      <div className={cn(
        "text-[10px] mb-1 px-1 transition-all uppercase tracking-widest font-semibold text-muted-foreground/60"
      )}>
        {MEAL_TYPE_LABELS[mealType]}
      </div>
      {slots.map((slot) => (
        <Dialog key={slot.id}>
          <div className="group relative mb-0.5">
            <DialogTrigger asChild>
              <button 
                title={slot.recipe.title}
                className="w-full text-left bg-card/90 backdrop-blur-sm rounded-md p-1.5 text-xs border border-border/30 hover:border-primary/50 hover:bg-card transition-colors"
              >
                <span className="line-clamp-1">{slot.recipe.title}</span>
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
      ))}
    </div>
  );
}

export function DraggableRecipe({ id, title, imageUrl }: { id: string; title: string; imageUrl: string | null }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id });
  const style = transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined;

  return (
    <div ref={setNodeRef} style={style} {...listeners} {...attributes}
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
