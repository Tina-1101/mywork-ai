export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  industry: string | null;
  company: string | null;
  role: string | null;
  background: string | null;
  archived: boolean;
  created_at: string;
}

export interface KnowledgeItem {
  id: string;
  title: string;
  content: string;
  tags: string[];
  source: string | null;
  category_id: string | null;
  workspace_id: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeCategory {
  id: string;
  name: string;
}

export interface FileItem {
  id: string;
  name: string;
  mime_type: string | null;
  size_bytes: number;
  parse_status: string;
  parse_error: string | null;
  created_at: string;
}

export interface SearchResult {
  type: "知识" | "文件";
  id: string;
  title: string;
  snippet: string;
  source: string;
  updated_at: string;
}
