'use client';

import { useState, useEffect, useCallback } from 'react';
import { Project } from '@/types';
import { DocumentService } from '@/lib/document-service';
import { AutoSaveService } from '@/lib/auto-save-service';
import { RichTextEditor } from '@/components/editor/rich-text-editor';
import { ProjectManager } from '@/components/project/project-manager';
import { DocumentList } from '@/components/document/document-list';
import { ExportDialog } from '@/components/export/export-dialog';
import { SearchDialog } from '@/components/search/search-dialog';
import { Save, Search, Download, Settings, Menu } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';

import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { ResizableHandle, ResizablePanel, ResizablePanelGroup } from '@/components/ui/resizable';

export function DocumentationBuilder() {
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentProjectId, setCurrentProjectId] = useState<string | null>(null);
  const [currentDocumentId, setCurrentDocumentId] = useState<string | null>(null);
  const [documentContent, setDocumentContent] = useState('');
  const [documentHtml, setDocumentHtml] = useState('');
  const [documentTitle, setDocumentTitle] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [isSearchDialogOpen, setIsSearchDialogOpen] = useState(false);

  // Load initial data
  useEffect(() => {
    const loadedProjects = DocumentService.getProjects();
    setProjects(loadedProjects);
    
    const savedProjectId = DocumentService.getCurrentProjectId();
    if (savedProjectId && loadedProjects.find(p => p.id === savedProjectId)) {
      setCurrentProjectId(savedProjectId);
    } else if (loadedProjects.length > 0) {
      setCurrentProjectId(loadedProjects[0].id);
      DocumentService.setCurrentProjectId(loadedProjects[0].id);
    }
  }, []);

  // Load document when selection changes
  useEffect(() => {
    if (currentDocumentId) {
      const currentProject = projects.find(p => p.id === currentProjectId);
      const document = currentProject?.documents.find(d => d.id === currentDocumentId);
      
      if (document) {
        setDocumentContent(document.content);
        setDocumentHtml(document.contentHtml);
        setDocumentTitle(document.title);
        setHasUnsavedChanges(false);
        
        // Start auto-save for this document
        AutoSaveService.startAutoSave(
          document.id,
          () => ({ content: documentContent, contentHtml: documentHtml })
        );
      }
    } else {
      // Stop auto-save when no document is selected
      if (currentDocumentId) {
        AutoSaveService.stopAutoSave(currentDocumentId);
      }
      setDocumentContent('');
      setDocumentHtml('');
      setDocumentTitle('');
      setHasUnsavedChanges(false);
    }

    return () => {
      if (currentDocumentId) {
        AutoSaveService.stopAutoSave(currentDocumentId);
      }
    };
  }, [currentDocumentId, projects, currentProjectId]);

  const refreshProjects = useCallback(() => {
    const loadedProjects = DocumentService.getProjects();
    setProjects(loadedProjects);
  }, []);

  const handleProjectSelect = useCallback((projectId: string) => {
    setCurrentProjectId(projectId);
    DocumentService.setCurrentProjectId(projectId);
    setCurrentDocumentId(null); // Clear document selection when switching projects
  }, []);

  const handleDocumentSelect = useCallback((documentId: string) => {
    setCurrentDocumentId(documentId);
    setIsSidebarOpen(false); // Close sidebar on mobile after selection
  }, []);

  const handleContentChange = useCallback((content: string, html: string) => {
    setDocumentContent(content);
    setDocumentHtml(html);
    setHasUnsavedChanges(true);
  }, []);

  const handleManualSave = useCallback(async () => {
    if (currentDocumentId && hasUnsavedChanges) {
      await AutoSaveService.manualSave(currentDocumentId, {
        content: documentContent,
        contentHtml: documentHtml
      });
      setHasUnsavedChanges(false);
      refreshProjects();
    }
  }, [currentDocumentId, hasUnsavedChanges, documentContent, documentHtml, refreshProjects]);

  const handleTitleChange = useCallback((newTitle: string) => {
    if (currentDocumentId && newTitle !== documentTitle) {
      DocumentService.updateDocument(currentDocumentId, { title: newTitle });
      setDocumentTitle(newTitle);
      refreshProjects();
    }
  }, [currentDocumentId, documentTitle, refreshProjects]);

  const currentProject = projects.find(p => p.id === currentProjectId);
  const currentDocument = currentProject?.documents.find(d => d.id === currentDocumentId);

  const Sidebar = () => (
    <div className="h-full flex flex-col bg-gray-50 border-r">
      <div className="p-4 border-b bg-white">
        <h1 className="text-xl font-bold text-gray-900">Doc Builder</h1>
      </div>
      
      <div className="flex-1 overflow-hidden flex flex-col">
        <div className="p-4">
          <ProjectManager
            projects={projects}
            currentProjectId={currentProjectId || undefined}
            onProjectSelect={handleProjectSelect}
            onProjectsChange={refreshProjects}
          />
        </div>
        
        <Separator />
        
        <div className="flex-1 p-4 overflow-hidden">
          {currentProject && (
            <DocumentList
              project={currentProject}
              currentDocumentId={currentDocumentId || undefined}
              onDocumentSelect={handleDocumentSelect}
              onDocumentsChange={refreshProjects}
            />
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="h-screen flex flex-col bg-white">
      {/* Header */}
      <header className="border-b bg-white px-4 py-2 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Sheet open={isSidebarOpen} onOpenChange={setIsSidebarOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="sm" className="md:hidden">
                <Menu className="h-4 w-4" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="w-80 p-0">
              <Sidebar />
            </SheetContent>
          </Sheet>
          
          <div className="flex items-center gap-2">
            {currentDocument && (
              <Input
                value={documentTitle}
                onChange={(e) => setDocumentTitle(e.target.value)}
                onBlur={(e) => handleTitleChange(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                className="text-lg font-semibold border-none shadow-none focus-visible:ring-0 px-0 bg-transparent"
                placeholder="Untitled Document"
              />
            )}
            {hasUnsavedChanges && (
              <Badge variant="secondary" className="text-xs">
                Unsaved
              </Badge>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="hidden sm:flex items-center gap-2">
            <Input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search..."
              className="w-64"
              onFocus={() => setIsSearchDialogOpen(true)}
            />
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setIsSearchDialogOpen(true)}
            >
              <Search className="h-4 w-4" />
            </Button>
          </div>
          
          <Button 
            variant="ghost" 
            size="sm" 
            onClick={handleManualSave}
            disabled={!hasUnsavedChanges}
          >
            <Save className="h-4 w-4" />
          </Button>
          
          {currentProject && (
            <ExportDialog 
              project={currentProject}
              trigger={
                <Button variant="ghost" size="sm">
                  <Download className="h-4 w-4" />
                </Button>
              }
            />
          )}
          
          <Button variant="ghost" size="sm">
            <Settings className="h-4 w-4" />
          </Button>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 flex overflow-hidden">
        <ResizablePanelGroup direction="horizontal">
          {/* Sidebar - Desktop */}
          <ResizablePanel defaultSize={25} minSize={20} maxSize={40} className="hidden md:block">
            <Sidebar />
          </ResizablePanel>
          
          <ResizableHandle className="hidden md:flex" />
          
          {/* Editor */}
          <ResizablePanel defaultSize={75}>
            <div className="h-full flex flex-col">
              {currentDocument ? (
                <div className="flex-1 p-4 overflow-hidden">
                  <RichTextEditor
                    content={documentHtml || documentContent}
                    onChange={handleContentChange}
                    placeholder="Start writing your documentation..."
                    className="h-full"
                  />
                </div>
              ) : (
                <div className="flex-1 flex items-center justify-center text-gray-500">
                  <div className="text-center">
                    <div className="text-6xl mb-4">📝</div>
                    <h2 className="text-xl font-semibold mb-2">Welcome to Doc Builder</h2>
                    <p>Select a document to start editing, or create a new one.</p>
                  </div>
                </div>
              )}
            </div>
          </ResizablePanel>
        </ResizablePanelGroup>
      </div>

      {/* Search Dialog */}
      <SearchDialog
        isOpen={isSearchDialogOpen}
        onClose={() => setIsSearchDialogOpen(false)}
        projects={projects}
        onDocumentSelect={handleDocumentSelect}
      />
    </div>
  );
}