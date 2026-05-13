'use client';

import React, { useEffect, useState } from 'react';
import dynamic from 'next/dynamic';
import '@uiw/react-md-editor/markdown-editor.css';
import '@uiw/react-markdown-preview/markdown.css';

const MDEditor = dynamic(() => import('@uiw/react-md-editor'), { ssr: false });

interface MarkdownEditorProps {
  value: string;
  onChange: (val?: string) => void;
  placeholder?: string;
  height?: number | string;
}

export function MarkdownEditor({ value, onChange, placeholder, height = '100%' }: MarkdownEditorProps) {
  const [colorMode, setColorMode] = useState<'light' | 'dark'>('light');

  useEffect(() => {
    // Check initial color mode
    const isDark = document.documentElement.classList.contains('dark');
    setColorMode(isDark ? 'dark' : 'light');

    // Observe changes to the html class for dark mode toggling
    const observer = new MutationObserver(() => {
      const isDarkNow = document.documentElement.classList.contains('dark');
      setColorMode(isDarkNow ? 'dark' : 'light');
    });

    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  const [preview, setPreview] = useState<'edit' | 'preview'>('edit');

  return (
    <div data-color-mode={colorMode} className="w-full h-full flex flex-col relative">
      <div className="absolute top-2 right-12 z-10 flex gap-2">
        <button
          type="button"
          onClick={() => setPreview(preview === 'edit' ? 'preview' : 'edit')}
          className="text-[10px] font-bold uppercase tracking-wider bg-muted/80 backdrop-blur-sm border px-2 py-1 rounded hover:bg-primary hover:text-white transition-colors"
        >
          {preview === 'edit' ? 'Preview' : 'Edit'}
        </button>
      </div>
      <MDEditor
        value={value}
        onChange={onChange}
        height={height}
        preview={preview}
        visibleDragbar={false}
        style={{ flex: 1 }}
        textareaProps={{
          placeholder: placeholder
        }}
      />
    </div>
  );
}
