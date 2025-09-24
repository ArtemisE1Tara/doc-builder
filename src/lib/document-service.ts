import { Project, Document, DocumentTemplate, TemplateType, STORAGE_KEYS } from '@/types';
import { v4 as uuidv4 } from 'uuid';

export class DocumentService {
  // Project Management
  static getProjects(): Project[] {
    if (typeof window === 'undefined') return [];
    
    const stored = localStorage.getItem(STORAGE_KEYS.PROJECTS);
    if (!stored) {
      const defaultProject = this.createDefaultProject();
      this.saveProjects([defaultProject]);
      return [defaultProject];
    }
    
    const projects = JSON.parse(stored) as Project[];
    return projects.map((p) => ({
      ...p,
      createdAt: new Date(p.createdAt),
      updatedAt: new Date(p.updatedAt),
      documents: p.documents.map((d) => ({
        ...d,
        createdAt: new Date(d.createdAt),
        updatedAt: new Date(d.updatedAt),
        comments: d.comments?.map((c) => ({
          ...c,
          createdAt: new Date(c.createdAt)
        })) || []
      }))
    }));
  }

  static saveProjects(projects: Project[]): void {
    if (typeof window === 'undefined') return;
    
    localStorage.setItem(STORAGE_KEYS.PROJECTS, JSON.stringify(projects));
  }

  static getCurrentProjectId(): string | null {
    if (typeof window === 'undefined') return null;
    
    return localStorage.getItem(STORAGE_KEYS.CURRENT_PROJECT);
  }

  static setCurrentProjectId(projectId: string): void {
    if (typeof window === 'undefined') return;
    
    localStorage.setItem(STORAGE_KEYS.CURRENT_PROJECT, projectId);
  }

  static createProject(name: string, description?: string): Project {
    const project: Project = {
      id: uuidv4(),
      name,
      description,
      documents: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const projects = this.getProjects();
    projects.push(project);
    this.saveProjects(projects);
    
    return project;
  }

  static updateProject(projectId: string, updates: Partial<Project>): Project | null {
    const projects = this.getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) return null;
    
    projects[projectIndex] = {
      ...projects[projectIndex],
      ...updates,
      updatedAt: new Date()
    };
    
    this.saveProjects(projects);
    return projects[projectIndex];
  }

  static deleteProject(projectId: string): boolean {
    const projects = this.getProjects();
    const filteredProjects = projects.filter(p => p.id !== projectId);
    
    if (filteredProjects.length === projects.length) return false;
    
    this.saveProjects(filteredProjects);
    
    // If we deleted the current project, set a new current project
    if (this.getCurrentProjectId() === projectId) {
      const newCurrent = filteredProjects[0];
      if (newCurrent) {
        this.setCurrentProjectId(newCurrent.id);
      }
    }
    
    return true;
  }

  // Document Management
  static createDocument(projectId: string, title: string, templateType?: TemplateType): Document | null {
    const projects = this.getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) return null;
    
    const template = templateType ? this.getTemplate(templateType) : null;
    const maxOrder = Math.max(0, ...projects[projectIndex].documents.map(d => d.order));
    
    const document: Document = {
      id: uuidv4(),
      title,
      content: template?.content || '',
      contentHtml: template?.contentHtml || '',
      createdAt: new Date(),
      updatedAt: new Date(),
      projectId,
      order: maxOrder + 1,
      templateType,
      comments: []
    };

    projects[projectIndex].documents.push(document);
    projects[projectIndex].updatedAt = new Date();
    
    this.saveProjects(projects);
    return document;
  }

  static updateDocument(documentId: string, updates: Partial<Document>): Document | null {
    const projects = this.getProjects();
    
    for (const project of projects) {
      const docIndex = project.documents.findIndex(d => d.id === documentId);
      if (docIndex !== -1) {
        project.documents[docIndex] = {
          ...project.documents[docIndex],
          ...updates,
          updatedAt: new Date()
        };
        project.updatedAt = new Date();
        
        this.saveProjects(projects);
        return project.documents[docIndex];
      }
    }
    
    return null;
  }

  static deleteDocument(documentId: string): boolean {
    const projects = this.getProjects();
    
    for (const project of projects) {
      const initialLength = project.documents.length;
      project.documents = project.documents.filter(d => d.id !== documentId);
      
      if (project.documents.length < initialLength) {
        project.updatedAt = new Date();
        this.saveProjects(projects);
        return true;
      }
    }
    
    return false;
  }

  static reorderDocuments(projectId: string, documentIds: string[]): boolean {
    const projects = this.getProjects();
    const projectIndex = projects.findIndex(p => p.id === projectId);
    
    if (projectIndex === -1) return false;
    
    const project = projects[projectIndex];
    const orderedDocs: Document[] = [];
    
    documentIds.forEach((id, index) => {
      const doc = project.documents.find(d => d.id === id);
      if (doc) {
        orderedDocs.push({ ...doc, order: index + 1 });
      }
    });
    
    projects[projectIndex].documents = orderedDocs;
    projects[projectIndex].updatedAt = new Date();
    
    this.saveProjects(projects);
    return true;
  }

  // Template Management
  static getTemplates(): DocumentTemplate[] {
    return [
      {
        id: 'user-guide',
        name: 'User Guide',
        description: 'A comprehensive guide for end users',
        type: TemplateType.USER_GUIDE,
        content: `# User Guide

## Introduction
Welcome to our application! This guide will help you get started.

## Getting Started
1. First step
2. Second step
3. Third step

## Features
### Feature 1
Description of feature 1

### Feature 2
Description of feature 2

## Troubleshooting
Common issues and solutions

## Support
Contact information for support`,
        contentHtml: `<h1>User Guide</h1><h2>Introduction</h2><p>Welcome to our application! This guide will help you get started.</p><h2>Getting Started</h2><ol><li>First step</li><li>Second step</li><li>Third step</li></ol><h2>Features</h2><h3>Feature 1</h3><p>Description of feature 1</p><h3>Feature 2</h3><p>Description of feature 2</p><h2>Troubleshooting</h2><p>Common issues and solutions</p><h2>Support</h2><p>Contact information for support</p>`
      },
      {
        id: 'api-docs',
        name: 'API Documentation',
        description: 'Technical documentation for APIs',
        type: TemplateType.API_DOCS,
        content: `# API Documentation

## Overview
Brief description of the API

## Authentication
How to authenticate with the API

## Endpoints

### GET /api/endpoint
Description of the endpoint

**Parameters:**
- \`param1\` (string): Description
- \`param2\` (number): Description

**Response:**
\`\`\`json
{
  "data": "example"
}
\`\`\`

### POST /api/endpoint
Description of the POST endpoint

## Error Codes
Common error codes and meanings`,
        contentHtml: `<h1>API Documentation</h1><h2>Overview</h2><p>Brief description of the API</p><h2>Authentication</h2><p>How to authenticate with the API</p><h2>Endpoints</h2><h3>GET /api/endpoint</h3><p>Description of the endpoint</p><p><strong>Parameters:</strong></p><ul><li><code>param1</code> (string): Description</li><li><code>param2</code> (number): Description</li></ul><p><strong>Response:</strong></p><pre><code class="language-json">{\n  "data": "example"\n}</code></pre><h3>POST /api/endpoint</h3><p>Description of the POST endpoint</p><h2>Error Codes</h2><p>Common error codes and meanings</p>`
      },
      {
        id: 'faq',
        name: 'FAQ',
        description: 'Frequently Asked Questions',
        type: TemplateType.FAQ,
        content: `# Frequently Asked Questions

## General Questions

### What is this application?
Answer to the question about what the application is.

### How do I get started?
Step-by-step instructions for getting started.

### Is there a mobile version?
Information about mobile compatibility.

## Technical Questions

### What browsers are supported?
List of supported browsers.

### How do I report a bug?
Instructions for reporting bugs.

## Billing Questions

### How much does it cost?
Pricing information.

### Can I cancel anytime?
Cancellation policy.`,
        contentHtml: `<h1>Frequently Asked Questions</h1><h2>General Questions</h2><h3>What is this application?</h3><p>Answer to the question about what the application is.</p><h3>How do I get started?</h3><p>Step-by-step instructions for getting started.</p><h3>Is there a mobile version?</h3><p>Information about mobile compatibility.</p><h2>Technical Questions</h2><h3>What browsers are supported?</h3><p>List of supported browsers.</p><h3>How do I report a bug?</h3><p>Instructions for reporting bugs.</p><h2>Billing Questions</h2><h3>How much does it cost?</h3><p>Pricing information.</p><h3>Can I cancel anytime?</h3><p>Cancellation policy.</p>`
      }
    ];
  }

  static getTemplate(type: TemplateType): DocumentTemplate | null {
    return this.getTemplates().find(t => t.type === type) || null;
  }

  // Utility Methods
  private static createDefaultProject(): Project {
    return {
      id: uuidv4(),
      name: 'My First Project',
      description: 'Welcome to your documentation builder!',
      documents: [],
      createdAt: new Date(),
      updatedAt: new Date(),
      isDefault: true
    };
  }
}