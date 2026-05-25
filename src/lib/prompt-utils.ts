export function extractVariables(content: string): string[] {
  const regex = /\{\{([^}]+)\}\}/g;
  const matches: string[] = [];
  let match;
  
  while ((match = regex.exec(content)) !== null) {
    const cleanVar = match[1].trim();
    if (cleanVar && !matches.includes(cleanVar)) {
      matches.push(cleanVar);
    }
  }
  
  return matches;
}

export function parseTags(tags: string[]): string[] {
  const uniqueTags: string[] = [];
  
  for (const tag of tags) {
    const cleanTag = tag.trim();
    if (!cleanTag) continue;
    
    const matchIdx = uniqueTags.findIndex(t => t.toLowerCase() === cleanTag.toLowerCase());
    if (matchIdx === -1) {
      uniqueTags.push(cleanTag);
    }
  }
  
  return uniqueTags;
}

export interface ParsedPrompt {
  title: string;
  categoryName: string;
  tags: string;
  description: string;
  content: string;
}

export function parseOneClickContent(text: string): ParsedPrompt {
  const titleMatch = text.match(/【标题】([\s\S]*?)(?=【|$)/);
  const categoryMatch = text.match(/【分类】([\s\S]*?)(?=【|$)/);
  const tagsMatch = text.match(/【标签】([\s\S]*?)(?=【|$)/);
  const descriptionMatch = text.match(/【描述】([\s\S]*?)(?=【|$)/);
  const contentMatch = text.match(/【内容】([\s\S]*?)(?=【|$)/);

  return {
    title: titleMatch ? titleMatch[1].trim() : '',
    categoryName: categoryMatch ? categoryMatch[1].trim() : '',
    tags: tagsMatch ? tagsMatch[1].trim() : '',
    description: descriptionMatch ? descriptionMatch[1].trim() : '',
    content: contentMatch ? contentMatch[1].trim() : '',
  };
}

