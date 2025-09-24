import Fuse from 'fuse.js';
import { Project, Document, SearchResult, SearchMatch } from '@/types';

export class SearchService {
  private static createFuseInstance(documents: Document[]) {
    const options = {
      keys: [
        { name: 'title', weight: 0.7 },
        { name: 'content', weight: 0.3 }
      ],
      includeMatches: true,
      includeScore: true,
      threshold: 0.3,
      minMatchCharLength: 2
    };

    return new Fuse(documents, options);
  }

  static searchDocuments(projects: Project[], query: string): SearchResult[] {
    if (!query.trim()) return [];

    const allDocuments = projects.flatMap(p => p.documents);
    const fuse = this.createFuseInstance(allDocuments);
    const results = fuse.search(query);

    return results.map(result => {
      const document = result.item;
      const matches: SearchMatch[] = [];

      if (result.matches) {
        for (const match of result.matches) {
          if (match.indices && match.value) {
            for (const [start, end] of match.indices) {
              matches.push({
                content: match.value.substring(start, end + 1),
                start,
                end: end + 1
              });
            }
          }
        }
      }

      return {
        documentId: document.id,
        documentTitle: document.title,
        matches
      };
    });
  }

  static searchInDocument(document: Document, query: string): SearchMatch[] {
    if (!query.trim()) return [];

    const matches: SearchMatch[] = [];
    const content = document.content.toLowerCase();
    const searchQuery = query.toLowerCase();
    
    let index = 0;
    while ((index = content.indexOf(searchQuery, index)) !== -1) {
      matches.push({
        content: document.content.substring(index, index + query.length),
        start: index,
        end: index + query.length
      });
      index += query.length;
    }

    return matches;
  }

  static highlightMatches(content: string, matches: SearchMatch[]): string {
    if (!matches.length) return content;

    // Sort matches by start position in descending order to avoid index shifting
    const sortedMatches = [...matches].sort((a, b) => b.start - a.start);
    
    let highlightedContent = content;
    
    for (const match of sortedMatches) {
      const before = highlightedContent.substring(0, match.start);
      const highlighted = `<mark>${highlightedContent.substring(match.start, match.end)}</mark>`;
      const after = highlightedContent.substring(match.end);
      highlightedContent = before + highlighted + after;
    }

    return highlightedContent;
  }
}