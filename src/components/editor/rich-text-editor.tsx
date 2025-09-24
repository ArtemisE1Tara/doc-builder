'use client';

import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Placeholder from '@tiptap/extension-placeholder';
import Typography from '@tiptap/extension-typography';
import { TextStyle } from '@tiptap/extension-text-style';
import TextAlign from '@tiptap/extension-text-align';
import ListItem from '@tiptap/extension-list-item';
import BulletList from '@tiptap/extension-bullet-list';
import OrderedList from '@tiptap/extension-ordered-list';
import { useEffect, useCallback } from 'react';
import { EditorToolbar } from './editor-toolbar';
import { cn } from '@/lib/utils';

interface RichTextEditorProps {
  content: string;
  placeholder?: string;
  onChange: (content: string, html: string) => void;
  editable?: boolean;
  className?: string;
  onFocus?: () => void;
  onBlur?: () => void;
}

export function RichTextEditor({
  content,
  placeholder = 'Start writing your documentation...',
  onChange,
  editable = true,
  className,
  onFocus,
  onBlur
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3, 4, 5, 6],
        },
        bulletList: {
          keepMarks: true,
          keepAttributes: false,
        },
        orderedList: {
          keepMarks: true,
          keepAttributes: false,
        },
      }),
      Placeholder.configure({
        placeholder,
      }),
      Typography,
      TextStyle,
      TextAlign.configure({
        types: ['heading', 'paragraph'],
      }),
      ListItem,
      BulletList.configure({
        HTMLAttributes: {
          class: 'prose-bullet-list',
        },
      }),
      OrderedList.configure({
        HTMLAttributes: {
          class: 'prose-ordered-list',
        },
      }),
    ],
    content,
    editable,
    onUpdate: ({ editor }) => {
      const html = editor.getHTML();
      const text = editor.getText();
      onChange(text, html);
    },
    onFocus: () => {
      onFocus?.();
    },
    onBlur: () => {
      onBlur?.();
    },
    editorProps: {
      attributes: {
        class: cn(
          'prose prose-sm sm:prose lg:prose-lg xl:prose-2xl mx-auto focus:outline-none',
          'prose-headings:font-semibold prose-headings:text-gray-900',
          'prose-p:text-gray-700 prose-p:leading-relaxed',
          'prose-strong:text-gray-900 prose-strong:font-semibold',
          'prose-em:text-gray-700 prose-em:italic',
          'prose-code:text-pink-600 prose-code:bg-gray-100 prose-code:px-1 prose-code:py-0.5 prose-code:rounded',
          'prose-pre:bg-gray-900 prose-pre:text-gray-100',
          'prose-blockquote:border-l-blue-500 prose-blockquote:border-l-4 prose-blockquote:pl-4 prose-blockquote:italic',
          'prose-ul:list-disc prose-ol:list-decimal',
          'prose-li:text-gray-700',
          'prose-a:text-blue-600 prose-a:underline hover:prose-a:text-blue-800',
          'min-h-[200px] max-w-none w-full px-4 py-3',
          className
        ),
      },
    },
  });

  // Update editor content when prop changes
  useEffect(() => {
    if (editor && content !== editor.getHTML()) {
      editor.commands.setContent(content);
    }
  }, [content, editor]);

  // Update editable state
  useEffect(() => {
    if (editor) {
      editor.setEditable(editable);
    }
  }, [editor, editable]);

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    if (!editor) return;

    // Handle keyboard shortcuts
    if (event.ctrlKey || event.metaKey) {
      switch (event.key) {
        case 'b':
          event.preventDefault();
          editor.chain().focus().toggleBold().run();
          break;
        case 'i':
          event.preventDefault();
          editor.chain().focus().toggleItalic().run();
          break;
        case 'u':
          event.preventDefault();
          editor.chain().focus().toggleUnderline().run();
          break;
        case 'k':
          event.preventDefault();
          // Could open link dialog here
          break;
      }
    }
  }, [editor]);

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);

  if (!editor) {
    return (
      <div className="w-full h-32 bg-gray-100 animate-pulse rounded-md flex items-center justify-center">
        <span className="text-gray-500">Loading editor...</span>
      </div>
    );
  }

  return (
    <div className="w-full border border-gray-200 rounded-lg overflow-hidden bg-white">
      {editable && <EditorToolbar editor={editor} />}
      <div className="prose-editor-content">
        <EditorContent 
          editor={editor} 
          className={cn(
            'min-h-[200px] max-h-[60vh] overflow-y-auto',
            !editable && 'cursor-default'
          )}
        />
      </div>
    </div>
  );
}