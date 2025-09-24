import { Document, AutoSaveOptions, STORAGE_KEYS } from '@/types';
import { DocumentService } from './document-service';

export class AutoSaveService {
  private static intervals: Map<string, NodeJS.Timeout> = new Map();
  private static pendingUpdates: Map<string, Partial<Document>> = new Map();

  static getSettings(): AutoSaveOptions {
    if (typeof window === 'undefined') {
      return { enabled: true, interval: 5000, maxVersions: 10 };
    }

    const stored = localStorage.getItem(STORAGE_KEYS.AUTO_SAVE_SETTINGS);
    if (!stored) {
      const defaultSettings: AutoSaveOptions = {
        enabled: true,
        interval: 5000, // 5 seconds
        maxVersions: 10
      };
      this.saveSettings(defaultSettings);
      return defaultSettings;
    }

    return JSON.parse(stored);
  }

  static saveSettings(settings: AutoSaveOptions): void {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEYS.AUTO_SAVE_SETTINGS, JSON.stringify(settings));
  }

  static startAutoSave(documentId: string, getCurrentContent: () => { content: string; contentHtml: string }): void {
    const settings = this.getSettings();
    
    if (!settings.enabled) return;

    // Clear existing interval for this document
    this.stopAutoSave(documentId);

    const interval = setInterval(() => {
      const { content, contentHtml } = getCurrentContent();
      
      // Check if content has actually changed
      const existing = this.pendingUpdates.get(documentId);
      if (existing?.content === content && existing?.contentHtml === contentHtml) {
        return;
      }

      // Store the pending update
      this.pendingUpdates.set(documentId, { content, contentHtml });

      // Perform the save
      this.performSave(documentId, { content, contentHtml });
    }, settings.interval);

    this.intervals.set(documentId, interval);
  }

  static stopAutoSave(documentId: string): void {
    const interval = this.intervals.get(documentId);
    if (interval) {
      clearInterval(interval);
      this.intervals.delete(documentId);
    }
    this.pendingUpdates.delete(documentId);
  }

  static manualSave(documentId: string, updates: Partial<Document>): Promise<Document | null> {
    return new Promise((resolve) => {
      // Clear any pending auto-save for this document
      this.pendingUpdates.delete(documentId);
      
      const result = this.performSave(documentId, updates);
      resolve(result);
    });
  }

  private static performSave(documentId: string, updates: Partial<Document>): Document | null {
    try {
      const result = DocumentService.updateDocument(documentId, updates);
      
      if (result) {
        // Store in recent documents for quick access
        this.updateRecentDocuments(documentId);
        
        // Optionally create a version history entry
        this.createVersionEntry(documentId, updates);
      }
      
      return result;
    } catch (error) {
      console.error('Auto-save failed:', error);
      return null;
    }
  }

  private static updateRecentDocuments(documentId: string): void {
    if (typeof window === 'undefined') return;

    const recentDocs = this.getRecentDocuments();
    const updatedRecent = [documentId, ...recentDocs.filter(id => id !== documentId)].slice(0, 10);
    
    localStorage.setItem(STORAGE_KEYS.RECENT_DOCUMENTS, JSON.stringify(updatedRecent));
  }

  static getRecentDocuments(): string[] {
    if (typeof window === 'undefined') return [];

    const stored = localStorage.getItem(STORAGE_KEYS.RECENT_DOCUMENTS);
    return stored ? JSON.parse(stored) : [];
  }

  private static createVersionEntry(documentId: string, updates: Partial<Document>): void {
    // This is a simplified version history - in a real app you might want more sophisticated versioning
    const settings = this.getSettings();
    const versionKey = `${STORAGE_KEYS.PROJECTS}-versions-${documentId}`;
    
    if (typeof window === 'undefined') return;

    const versions = JSON.parse(localStorage.getItem(versionKey) || '[]');
    
    versions.unshift({
      timestamp: new Date().toISOString(),
      content: updates.content,
      contentHtml: updates.contentHtml
    });

    // Keep only the specified number of versions
    const trimmedVersions = versions.slice(0, settings.maxVersions);
    
    localStorage.setItem(versionKey, JSON.stringify(trimmedVersions));
  }

  static getDocumentVersions(documentId: string): Array<{ timestamp: string; content: string; contentHtml: string }> {
    if (typeof window === 'undefined') return [];

    const versionKey = `${STORAGE_KEYS.PROJECTS}-versions-${documentId}`;
    const stored = localStorage.getItem(versionKey);
    
    return stored ? JSON.parse(stored) : [];
  }

  static restoreVersion(documentId: string, versionIndex: number): Document | null {
    const versions = this.getDocumentVersions(documentId);
    const version = versions[versionIndex];
    
    if (!version) return null;

    return DocumentService.updateDocument(documentId, {
      content: version.content,
      contentHtml: version.contentHtml
    });
  }

  // Clean up when the document editor is unmounted
  static cleanup(): void {
    this.intervals.forEach((interval) => clearInterval(interval));
    this.intervals.clear();
    this.pendingUpdates.clear();
  }

  // Check if there are unsaved changes
  static hasUnsavedChanges(documentId: string): boolean {
    return this.pendingUpdates.has(documentId);
  }

  // Get pending changes for a document
  static getPendingChanges(documentId: string): Partial<Document> | undefined {
    return this.pendingUpdates.get(documentId);
  }
}