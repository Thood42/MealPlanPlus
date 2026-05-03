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

  return (
    <div data-color-mode={colorMode} className="w-full h-full flex flex-col">
      <MDEditor
        value={value}
        onChange={onChange}
        height={height}
        preview="edit"
        visibleDragbar={false}
        style={{ flex: 1 }}
        textareaProps={{
          placeholder: placeholder
        }}
      />
    </div>
  );
}
