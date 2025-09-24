'use client';

import { useState, useEffect } from 'react';
import { Project, SearchResult } from '@/types';
import { SearchService } from '@/lib/search-service';
import { Search, X, FileText } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Card, CardContent } from '@/components/ui/card';

interface SearchDialogProps {
  isOpen: boolean;
  onClose: () => void;
  projects: Project[];
  onDocumentSelect: (documentId: string) => void;
}

export function SearchDialog({ 
  isOpen, 
  onClose, 
  projects, 
  onDocumentSelect 
}: SearchDialogProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);

  // Debounced search
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      return;
    }

    setIsSearching(true);
    const timeoutId = setTimeout(() => {
      const searchResults = SearchService.searchDocuments(projects, query);
      setResults(searchResults);
      setIsSearching(false);
    }, 300);

    return () => clearTimeout(timeoutId);
  }, [query, projects]);

  const handleDocumentClick = (documentId: string) => {
    onDocumentSelect(documentId);
    onClose();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      onClose();
    }
  };



  const getProjectName = (documentId: string): string => {
    for (const project of projects) {
      const document = project.documents.find(d => d.id === documentId);
      if (document) return project.name;
    }
    return 'Unknown Project';
  };

  const highlightMatch = (text: string, query: string): React.ReactNode => {
    if (!query.trim()) return text;
    
    const regex = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    const parts = text.split(regex);
    
    return parts.map((part, index) => 
      regex.test(part) ? (
        <mark key={index} className="bg-yellow-200 rounded px-1">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Search className="h-5 w-5" />
            Search Documentation
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 min-h-0">
          {/* Search Input */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Search across all documents..."
              className="pl-10 pr-10"
              autoFocus
            />
            {query && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setQuery('')}
                className="absolute right-1 top-1/2 transform -translate-y-1/2 h-6 w-6 p-0"
              >
                <X className="h-4 w-4" />
              </Button>
            )}
          </div>

          {/* Search Results */}
          <ScrollArea className="flex-1">
            <div className="space-y-2">
              {isSearching && (
                <div className="text-center py-8 text-gray-500">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                  <p>Searching...</p>
                </div>
              )}

              {!isSearching && query && results.length === 0 && (
                <div className="text-center py-8 text-gray-500">
                  <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No results found for &ldquo;{query}&rdquo;</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Try searching with different keywords
                  </p>
                </div>
              )}

              {!isSearching && !query && (
                <div className="text-center py-8 text-gray-500">
                  <Search className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Search across all your documents</p>
                  <p className="text-sm text-gray-400 mt-1">
                    Type to find content, titles, or specific phrases
                  </p>
                </div>
              )}

              {results.map((result) => (
                <Card 
                  key={result.documentId}
                  className="cursor-pointer hover:bg-gray-50 transition-colors"
                  onClick={() => handleDocumentClick(result.documentId)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-start gap-3">
                      <FileText className="h-5 w-5 text-gray-400 mt-0.5 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <h3 className="font-medium text-sm truncate">
                            {highlightMatch(result.documentTitle, query)}
                          </h3>
                          <Badge variant="secondary" className="text-xs shrink-0">
                            {getProjectName(result.documentId)}
                          </Badge>
                        </div>
                        
                        {result.matches.length > 0 && (
                          <div className="space-y-1">
                            {result.matches.slice(0, 3).map((match, index) => (
                              <div 
                                key={index} 
                                className="text-xs text-gray-600 bg-gray-50 p-2 rounded"
                              >
                                ...{highlightMatch(match.content, query)}...
                              </div>
                            ))}
                            {result.matches.length > 3 && (
                              <div className="text-xs text-gray-500">
                                +{result.matches.length - 3} more matches
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>

        {/* Footer */}
        <div className="flex justify-between items-center text-xs text-gray-500 pt-2 border-t">
          <span>
            {results.length > 0 && `${results.length} result${results.length !== 1 ? 's' : ''} found`}
          </span>
          <span>Press Esc to close</span>
        </div>
      </DialogContent>
    </Dialog>
  );
}