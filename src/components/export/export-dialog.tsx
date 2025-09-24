'use client';

import { useState } from 'react';
import { Project } from '@/types';
import { ExportService } from '@/lib/export-service';
import { FileText, Globe, Code } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';

interface ExportDialogProps {
  project: Project;
  trigger: React.ReactNode;
}

export function ExportDialog({ project, trigger }: ExportDialogProps) {
  const [format, setFormat] = useState<'pdf' | 'html' | 'markdown'>('pdf');
  const [includeComments, setIncludeComments] = useState(false);
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>(
    project.documents.map(d => d.id)
  );
  const [isExporting, setIsExporting] = useState(false);

  const handleExport = async () => {
    setIsExporting(true);
    
    try {
      await ExportService.exportProject(project, format, {
        format,
        includeComments,
        documentIds: selectedDocuments.length === project.documents.length 
          ? undefined 
          : selectedDocuments
      });
    } catch (error) {
      console.error('Export failed:', error);
      // In a real app, you'd show a toast notification here
    } finally {
      setIsExporting(false);
    }
  };

  const toggleDocument = (documentId: string) => {
    setSelectedDocuments(prev => 
      prev.includes(documentId)
        ? prev.filter(id => id !== documentId)
        : [...prev, documentId]
    );
  };

  const toggleAll = () => {
    setSelectedDocuments(prev => 
      prev.length === project.documents.length ? [] : project.documents.map(d => d.id)
    );
  };

  const formatIcons = {
    pdf: FileText,
    html: Globe,
    markdown: Code
  };

  const FormatIcon = formatIcons[format];

  return (
    <Dialog>
      <DialogTrigger asChild>
        {trigger}
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Export Project</DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Format Selection */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Export Format</Label>
            <RadioGroup value={format} onValueChange={(value: string) => setFormat(value as 'pdf' | 'html' | 'markdown')}>
              <div className="grid grid-cols-3 gap-2">
                <Card className={`cursor-pointer transition-all hover:bg-gray-50 ${format === 'pdf' ? 'ring-2 ring-blue-500' : ''}`}>
                  <CardContent className="p-3 text-center">
                    <RadioGroupItem value="pdf" id="pdf" className="sr-only" />
                    <label htmlFor="pdf" className="cursor-pointer">
                      <FileText className="h-6 w-6 mx-auto mb-1" />
                      <div className="text-xs font-medium">PDF</div>
                    </label>
                  </CardContent>
                </Card>
                
                <Card className={`cursor-pointer transition-all hover:bg-gray-50 ${format === 'html' ? 'ring-2 ring-blue-500' : ''}`}>
                  <CardContent className="p-3 text-center">
                    <RadioGroupItem value="html" id="html" className="sr-only" />
                    <label htmlFor="html" className="cursor-pointer">
                      <Globe className="h-6 w-6 mx-auto mb-1" />
                      <div className="text-xs font-medium">HTML</div>
                    </label>
                  </CardContent>
                </Card>
                
                <Card className={`cursor-pointer transition-all hover:bg-gray-50 ${format === 'markdown' ? 'ring-2 ring-blue-500' : ''}`}>
                  <CardContent className="p-3 text-center">
                    <RadioGroupItem value="markdown" id="markdown" className="sr-only" />
                    <label htmlFor="markdown" className="cursor-pointer">
                      <Code className="h-6 w-6 mx-auto mb-1" />
                      <div className="text-xs font-medium">Markdown</div>
                    </label>
                  </CardContent>
                </Card>
              </div>
            </RadioGroup>
          </div>

          {/* Document Selection */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <Label className="text-sm font-medium">Documents</Label>
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={toggleAll}
                className="text-xs"
              >
                {selectedDocuments.length === project.documents.length ? 'Deselect All' : 'Select All'}
              </Button>
            </div>
            
            <div className="space-y-2 max-h-32 overflow-y-auto">
              {project.documents.map((document) => (
                <div key={document.id} className="flex items-center space-x-2">
                  <Checkbox
                    id={document.id}
                    checked={selectedDocuments.includes(document.id)}
                    onCheckedChange={() => toggleDocument(document.id)}
                  />
                  <Label 
                    htmlFor={document.id} 
                    className="text-sm cursor-pointer flex-1 truncate"
                  >
                    {document.title}
                  </Label>
                </div>
              ))}
            </div>
          </div>

          {/* Options */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">Options</Label>
            <div className="flex items-center space-x-2">
              <Checkbox
                id="include-comments"
                checked={includeComments}
                onCheckedChange={(checked: boolean) => setIncludeComments(checked)}
              />
              <Label htmlFor="include-comments" className="text-sm cursor-pointer">
                Include comments
              </Label>
            </div>
          </div>

          {/* Export Button */}
          <div className="flex justify-end gap-2">
            <Button 
              onClick={handleExport}
              disabled={selectedDocuments.length === 0 || isExporting}
              className="flex items-center gap-2"
            >
              <FormatIcon className="h-4 w-4" />
              {isExporting ? 'Exporting...' : `Export as ${format.toUpperCase()}`}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}