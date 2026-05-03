'use client';

import React from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Search, Grid3X3, List, X } from 'lucide-react';

interface RecipeSearchProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  viewMode: 'grid' | 'list';
  onToggleView: () => void;
  availableTags: string[];
  selectedTags: string[];
  onTagSelect: (tags: string[]) => void;
}

export function RecipeSearch({
  searchQuery, onSearchChange, viewMode, onToggleView,
  availableTags, selectedTags, onTagSelect,
}: RecipeSearchProps) {
  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      onTagSelect(selectedTags.filter((t) => t !== tag));
    } else {
      onTagSelect([...selectedTags, tag]);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input id="recipe-search" placeholder="Search recipes..." value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)} className="pl-10" />
          {searchQuery && (
            <button onClick={() => onSearchChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors">
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <Button id="toggle-view" variant="outline" size="icon" onClick={onToggleView}>
          {viewMode === 'grid' ? <List className="h-4 w-4" /> : <Grid3X3 className="h-4 w-4" />}
        </Button>
      </div>
      {availableTags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {availableTags.map((tag) => (
            <Badge key={tag} variant={selectedTags.includes(tag) ? 'default' : 'outline'}
              className="cursor-pointer transition-all duration-200 hover:scale-105"
              onClick={() => toggleTag(tag)}>
              {tag}
              {selectedTags.includes(tag) && <X className="h-3 w-3 ml-1" />}
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
