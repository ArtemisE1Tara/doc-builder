export interface Document {
  id: string;
  title: string;
  content: string;
  contentHtml: string;
  createdAt: Date;
  updatedAt: Date;
  projectId: string;
  order: number;
  templateType?: TemplateType;
  comments?: Comment[];
}

export interface Project {
  id: string;
  name: string;
  description?: string;
  documents: Document[];
  createdAt: Date;
  updatedAt: Date;
  isDefault?: boolean;
}

export interface Comment {
  id: string;
  content: string;
  author: string;
  createdAt: Date;
  documentId: string;
  position?: {
    start: number;
    end: number;
  };
}

export enum TemplateType {
  USER_GUIDE = 'user-guide',
  API_DOCS = 'api-docs',
  FAQ = 'faq',
  BLANK = 'blank'
}

export interface DocumentTemplate {
  id: string;
  name: string;
  description: string;
  type: TemplateType;
  content: string;
  contentHtml: string;
}

export interface ExportOptions {
  format: 'pdf' | 'html' | 'markdown';
  includeComments?: boolean;
  documentIds?: string[];
}

export interface SearchResult {
  documentId: string;
  documentTitle: string;
  matches: SearchMatch[];
}

export interface SearchMatch {
  content: string;
  start: number;
  end: number;
}

export interface EditorToolbarItem {
  type: 'button' | 'dropdown' | 'separator';
  icon?: string;
  label?: string;
  action?: () => void;
  isActive?: boolean;
  options?: { label: string; action: () => void }[];
}

export interface AutoSaveOptions {
  enabled: boolean;
  interval: number; // in milliseconds
  maxVersions: number;
}

// Local storage keys
export const STORAGE_KEYS = {
  PROJECTS: 'doc-builder-projects',
  CURRENT_PROJECT: 'doc-builder-current-project',
  AUTO_SAVE_SETTINGS: 'doc-builder-auto-save',
  RECENT_DOCUMENTS: 'doc-builder-recent-docs'
} as const;