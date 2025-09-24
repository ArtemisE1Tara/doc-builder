'use client';

import { useState } from 'react';
import { Document, Project, TemplateType } from '@/types';
import { DocumentService } from '@/lib/document-service';
import { 
  Plus, 
  FileText, 
  MoreVertical, 
  Trash2, 
  Copy,
  GripVertical,
  Clock
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { 
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { format } from 'date-fns';
import {
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core';
import {
  SortableContext,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

interface DocumentListProps {
  project: Project;
  currentDocumentId?: string;
  onDocumentSelect: (documentId: string) => void;
  onDocumentsChange: () => void;
}

interface SortableDocumentItemProps {
  document: Document;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
}

function SortableDocumentItem({ 
  document, 
  isSelected, 
  onSelect, 
  onDelete, 
  onDuplicate 
}: SortableDocumentItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id: document.id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
  };

  const getTemplateColor = (type?: TemplateType) => {
    switch (type) {
      case TemplateType.USER_GUIDE:
        return 'bg-blue-100 text-blue-800';
      case TemplateType.API_DOCS:
        return 'bg-green-100 text-green-800';
      case TemplateType.FAQ:
        return 'bg-purple-100 text-purple-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const hasRecentChanges = () => {
    const now = new Date();
    const updated = new Date(document.updatedAt);
    const diffInHours = (now.getTime() - updated.getTime()) / (1000 * 60 * 60);
    return diffInHours < 24;
  };

  return (
    <div ref={setNodeRef} style={style}>
      <Card 
        className={`cursor-pointer transition-all hover:shadow-md group ${
          isSelected ? 'ring-2 ring-blue-500 bg-blue-50' : 'hover:bg-gray-50'
        } ${isDragging ? 'shadow-lg' : ''}`}
        onClick={onSelect}
      >
        <CardHeader className="pb-2">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm flex items-center gap-2 flex-1 min-w-0">
              <div 
                {...attributes}
                {...listeners}
                className="cursor-grab active:cursor-grabbing p-1 -ml-1 opacity-0 group-hover:opacity-100 transition-opacity"
              >
                <GripVertical className="h-4 w-4 text-gray-400" />
              </div>
              <FileText className="h-4 w-4 flex-shrink-0" />
              <span className="truncate">{document.title}</span>
              {hasRecentChanges() && (
                <Clock className="h-3 w-3 text-orange-500 flex-shrink-0" />
              )}
            </CardTitle>
            <DropdownMenu>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <Button variant="ghost" size="sm" className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <MoreVertical className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem onClick={(e) => {
                  e.stopPropagation();
                  onDuplicate(document.id);
                }}>
                  <Copy className="h-4 w-4 mr-2" />
                  Duplicate
                </DropdownMenuItem>
                <DropdownMenuItem 
                  onClick={(e) => {
                    e.stopPropagation();
                    onDelete(document.id);
                  }}
                  className="text-red-600"
                >
                  <Trash2 className="h-4 w-4 mr-2" />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </CardHeader>
        <CardContent className="pt-0">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              {document.templateType && (
                <Badge variant="secondary" className={`text-xs ${getTemplateColor(document.templateType)}`}>
                  {document.templateType.replace('-', ' ')}
                </Badge>
              )}
            </div>
            <span className="text-xs text-gray-500">
              {format(document.updatedAt, 'MMM dd')}
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export function DocumentList({ 
  project, 
  currentDocumentId, 
  onDocumentSelect, 
  onDocumentsChange 
}: DocumentListProps) {
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newDocumentTitle, setNewDocumentTitle] = useState('');
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType | undefined>();
  const [deleteDocumentId, setDeleteDocumentId] = useState<string | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 8,
      },
    })
  );

  const templates = DocumentService.getTemplates();
  const sortedDocuments = [...project.documents].sort((a, b) => a.order - b.order);

  const handleCreateDocument = () => {
    if (!newDocumentTitle.trim()) return;

    DocumentService.createDocument(project.id, newDocumentTitle.trim(), selectedTemplate);
    onDocumentsChange();
    
    setNewDocumentTitle('');
    setSelectedTemplate(undefined);
    setIsCreateDialogOpen(false);
  };

  const handleDeleteDocument = (documentId: string) => {
    DocumentService.deleteDocument(documentId);
    onDocumentsChange();
    setDeleteDocumentId(null);
  };

  const handleDuplicateDocument = (documentId: string) => {
    const originalDoc = project.documents.find(d => d.id === documentId);
    if (!originalDoc) return;

    DocumentService.createDocument(project.id, `${originalDoc.title} (Copy)`);
    onDocumentsChange();
  };

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = sortedDocuments.findIndex(doc => doc.id === active.id);
      const newIndex = sortedDocuments.findIndex(doc => doc.id === over.id);
      
      const reorderedIds = [...sortedDocuments];
      const [removed] = reorderedIds.splice(oldIndex, 1);
      reorderedIds.splice(newIndex, 0, removed);
      
      DocumentService.reorderDocuments(project.id, reorderedIds.map(doc => doc.id));
      onDocumentsChange();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-base font-medium">Documents</h3>
        <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm">
              <Plus className="h-4 w-4 mr-2" />
              New Document
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Document</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <label htmlFor="document-title" className="text-sm font-medium">
                  Document Title
                </label>
                <Input
                  id="document-title"
                  value={newDocumentTitle}
                  onChange={(e) => setNewDocumentTitle(e.target.value)}
                  placeholder="Enter document title..."
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateDocument()}
                />
              </div>
              <div className="space-y-2">
                <label className="text-sm font-medium">Template (Optional)</label>
                <div className="grid grid-cols-2 gap-2">
                  <Card 
                    className={`cursor-pointer transition-all hover:bg-gray-50 ${
                      selectedTemplate === undefined ? 'ring-2 ring-blue-500' : ''
                    }`}
                    onClick={() => setSelectedTemplate(undefined)}
                  >
                    <CardContent className="p-3">
                      <div className="text-sm font-medium">Blank Document</div>
                      <div className="text-xs text-gray-500">Start from scratch</div>
                    </CardContent>
                  </Card>
                  {templates.map((template) => (
                    <Card 
                      key={template.id}
                      className={`cursor-pointer transition-all hover:bg-gray-50 ${
                        selectedTemplate === template.type ? 'ring-2 ring-blue-500' : ''
                      }`}
                      onClick={() => setSelectedTemplate(template.type)}
                    >
                      <CardContent className="p-3">
                        <div className="text-sm font-medium">{template.name}</div>
                        <div className="text-xs text-gray-500">{template.description}</div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreateDocument} disabled={!newDocumentTitle.trim()}>
                  Create Document
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <ScrollArea className="h-[400px]">
        {sortedDocuments.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
            <p className="text-sm">No documents yet</p>
            <p className="text-xs text-gray-400">Create your first document to get started</p>
          </div>
        ) : (
          <DndContext sensors={sensors} onDragEnd={handleDragEnd}>
            <SortableContext items={sortedDocuments.map(doc => doc.id)} strategy={verticalListSortingStrategy}>
              <div className="space-y-2">
                {sortedDocuments.map((document) => (
                  <SortableDocumentItem
                    key={document.id}
                    document={document}
                    isSelected={currentDocumentId === document.id}
                    onSelect={() => onDocumentSelect(document.id)}
                    onDelete={setDeleteDocumentId}
                    onDuplicate={handleDuplicateDocument}
                  />
                ))}
              </div>
            </SortableContext>
          </DndContext>
        )}
      </ScrollArea>

      <AlertDialog open={!!deleteDocumentId} onOpenChange={() => setDeleteDocumentId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Document</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete this document? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction 
              onClick={() => deleteDocumentId && handleDeleteDocument(deleteDocumentId)}
              className="bg-red-600 hover:bg-red-700"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}