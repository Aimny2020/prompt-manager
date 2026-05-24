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
