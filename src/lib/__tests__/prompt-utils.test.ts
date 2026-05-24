import { describe, it, expect } from 'vitest';
import { extractVariables, parseTags } from '../prompt-utils';

describe('Prompt Utilities', () => {
  it('should parse template variables successfully', () => {
    const text = 'Translate {{text}} to {{language}}. Ensure tone is {{tone}}.';
    const variables = extractVariables(text);
    expect(variables).toEqual(['text', 'language', 'tone']);
  });

  it('should return empty list when no variables exist', () => {
    const text = 'No variables here.';
    expect(extractVariables(text)).toEqual([]);
  });

  it('should return unique variables preserving ordering', () => {
    const text = 'Repeat {{item}}, write details on {{item}} and {{desc}}.';
    expect(extractVariables(text)).toEqual(['item', 'desc']);
  });

  it('should clean and deduplicate tags', () => {
    const rawTags = [' SQL ', 'sql', '  Python', 'SQL'];
    expect(parseTags(rawTags)).toEqual(['SQL', 'Python']);
  });
});
