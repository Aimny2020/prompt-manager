export interface Category {
  id: number;
  name: string;
  _count?: { prompts: number };
}

export interface Tag {
  id: number;
  name: string;
}

export interface PromptTag {
  tag: Tag;
}

export interface Prompt {
  id: number;
  title: string;
  content: string;
  description: string | null;
  isFavorite: boolean;
  copyCount: number;
  categoryId: number | null;
  category: Category | null;
  tags: PromptTag[];
  createdAt?: Date | string;
  updatedAt?: Date | string;
}
