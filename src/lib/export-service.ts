import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import TurndownService from 'turndown';
import { Document, Project, ExportOptions } from '@/types';

export class ExportService {
  private static turndownService = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced'
  });

  static async exportAsMarkdown(documents: Document[], options?: ExportOptions): Promise<string> {
    let markdown = '';
    
    for (const doc of documents) {
      markdown += `# ${doc.title}\n\n`;
      
      // Convert HTML content to markdown
      const markdownContent = this.turndownService.turndown(doc.contentHtml || doc.content);
      markdown += markdownContent;
      
      // Add comments if requested
      if (options?.includeComments && doc.comments && doc.comments.length > 0) {
        markdown += '\n\n## Comments\n\n';
        for (const comment of doc.comments) {
          markdown += `**${comment.author}** (${comment.createdAt.toLocaleDateString()}): ${comment.content}\n\n`;
        }
      }
      
      markdown += '\n\n---\n\n';
    }
    
    return markdown.trim();
  }

  static async exportAsHTML(documents: Document[], projectName: string, options?: ExportOptions): Promise<string> {
    let html = `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${projectName} - Documentation</title>
    <style>
        body {
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', sans-serif;
            line-height: 1.6;
            color: #333;
            max-width: 800px;
            margin: 0 auto;
            padding: 20px;
            background-color: #fff;
        }
        h1, h2, h3, h4, h5, h6 {
            color: #2c3e50;
            margin-top: 2em;
            margin-bottom: 0.5em;
        }
        h1 {
            border-bottom: 2px solid #3498db;
            padding-bottom: 0.3em;
        }
        code {
            background-color: #f4f4f4;
            padding: 2px 4px;
            border-radius: 3px;
            font-family: 'Monaco', 'Menlo', 'Ubuntu Mono', monospace;
        }
        pre {
            background-color: #f4f4f4;
            padding: 15px;
            border-radius: 5px;
            overflow-x: auto;
        }
        blockquote {
            border-left: 4px solid #3498db;
            margin: 1em 0;
            padding-left: 1em;
            color: #666;
        }
        .document-separator {
            border: none;
            height: 2px;
            background: linear-gradient(to right, #3498db, transparent);
            margin: 3em 0;
        }
        .comments-section {
            background-color: #f8f9fa;
            padding: 15px;
            border-radius: 5px;
            margin-top: 2em;
        }
        .comment {
            margin-bottom: 15px;
            padding: 10px;
            background-color: white;
            border-radius: 3px;
            border-left: 3px solid #3498db;
        }
        .comment-author {
            font-weight: bold;
            color: #2c3e50;
        }
        .comment-date {
            color: #7f8c8d;
            font-size: 0.9em;
        }
        .toc {
            background-color: #f8f9fa;
            padding: 20px;
            border-radius: 5px;
            margin-bottom: 2em;
        }
        .toc ul {
            list-style-type: none;
            padding-left: 0;
        }
        .toc li {
            margin: 5px 0;
        }
        .toc a {
            color: #3498db;
            text-decoration: none;
        }
        .toc a:hover {
            text-decoration: underline;
        }
    </style>
</head>
<body>
    <h1>${projectName} Documentation</h1>
    <p>Generated on ${new Date().toLocaleDateString()}</p>`;

    // Add table of contents
    if (documents.length > 1) {
      html += `
    <div class="toc">
        <h2>Table of Contents</h2>
        <ul>`;
      
      for (const doc of documents) {
        const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        html += `<li><a href="#${slug}">${doc.title}</a></li>`;
      }
      
      html += `
        </ul>
    </div>`;
    }

    // Add documents
    for (let i = 0; i < documents.length; i++) {
      const doc = documents[i];
      const slug = doc.title.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      
      html += `
    <div id="${slug}">
        <h1>${doc.title}</h1>
        ${doc.contentHtml || `<div>${doc.content}</div>`}
    </div>`;

      // Add comments if requested
      if (options?.includeComments && doc.comments && doc.comments.length > 0) {
        html += `
    <div class="comments-section">
        <h3>Comments</h3>`;
        
        for (const comment of doc.comments) {
          html += `
        <div class="comment">
            <div class="comment-author">${comment.author}</div>
            <div class="comment-date">${comment.createdAt.toLocaleDateString()}</div>
            <div>${comment.content}</div>
        </div>`;
        }
        
        html += `
    </div>`;
      }

      // Add separator between documents (except for the last one)
      if (i < documents.length - 1) {
        html += `<hr class="document-separator">`;
      }
    }

    html += `
</body>
</html>`;

    return html;
  }

  static async exportAsPDF(documents: Document[], projectName: string, options?: ExportOptions): Promise<Blob> {
    // Create HTML content
    const htmlContent = await this.exportAsHTML(documents, projectName, options);
    
    // Create a temporary div to render the HTML
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = htmlContent;
    tempDiv.style.position = 'absolute';
    tempDiv.style.left = '-9999px';
    tempDiv.style.width = '800px';
    document.body.appendChild(tempDiv);

    try {
      // Convert HTML to canvas
      const canvas = await html2canvas(tempDiv, {
        scale: 2,
        useCORS: true,
        allowTaint: true
      });

      // Create PDF
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'mm',
        format: 'a4'
      });

      const imgData = canvas.toDataURL('image/png');
      const imgWidth = 210; // A4 width in mm
      const pageHeight = 295; // A4 height in mm
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      let heightLeft = imgHeight;
      let position = 0;

      // Add first page
      pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
      heightLeft -= pageHeight;

      // Add additional pages if needed
      while (heightLeft >= 0) {
        position = heightLeft - imgHeight;
        pdf.addPage();
        pdf.addImage(imgData, 'PNG', 0, position, imgWidth, imgHeight);
        heightLeft -= pageHeight;
      }

      return new Blob([pdf.output('blob')], { type: 'application/pdf' });
    } finally {
      // Clean up
      document.body.removeChild(tempDiv);
    }
  }

  static downloadFile(content: string | Blob, filename: string, mimeType: string): void {
    const blob = content instanceof Blob ? content : new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  static async exportProject(project: Project, format: 'pdf' | 'html' | 'markdown', options?: ExportOptions): Promise<void> {
    const documents = options?.documentIds 
      ? project.documents.filter(doc => options.documentIds!.includes(doc.id))
      : project.documents;

    const timestamp = new Date().toISOString().split('T')[0];
    const baseFilename = `${project.name}-${timestamp}`;

    switch (format) {
      case 'markdown':
        const markdown = await this.exportAsMarkdown(documents, options);
        this.downloadFile(markdown, `${baseFilename}.md`, 'text/markdown');
        break;
        
      case 'html':
        const html = await this.exportAsHTML(documents, project.name, options);
        this.downloadFile(html, `${baseFilename}.html`, 'text/html');
        break;
        
      case 'pdf':
        const pdf = await this.exportAsPDF(documents, project.name, options);
        this.downloadFile(pdf, `${baseFilename}.pdf`, 'application/pdf');
        break;
    }
  }
}