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

export async function copyTextToClipboard(text: string): Promise<boolean> {
  // Try to use navigator.clipboard if available and context is secure
  if (typeof window !== 'undefined' && window.navigator && window.navigator.clipboard) {
    try {
      await window.navigator.clipboard.writeText(text);
      return true;
    } catch (err) {
      console.warn('navigator.clipboard failed, attempting fallback:', err);
    }
  }

  // Fallback to document.execCommand('copy')
  try {
    const textArea = document.createElement('textarea');
    textArea.value = text;
    
    // Avoid scrolling to bottom in some browsers
    textArea.style.top = '0';
    textArea.style.left = '0';
    textArea.style.position = 'fixed';
    textArea.style.opacity = '0';
    
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    
    const successful = document.execCommand('copy');
    document.body.removeChild(textArea);
    
    if (successful) {
      return true;
    } else {
      throw new Error('document.execCommand copy was unsuccessful');
    }
  } catch (err) {
    console.error('Fallback copy method failed:', err);
    return false;
  }
}

