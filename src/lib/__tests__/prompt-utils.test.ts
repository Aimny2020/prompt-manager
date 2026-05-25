import { describe, it, expect } from 'vitest';
import { extractVariables, parseTags, parseOneClickContent } from '../prompt-utils';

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

describe('parseOneClickContent', () => {
  it('should parse formatted text block correctly', () => {
    const text = `
      【标题】 智能周报生成器
      【分类】工作生产力
      【标签】 周报, 总结, 办公
      【描述】 快速将零散的工作记录转换成格式标准的周报。
      【内容】
      请根据以下提供的工作内容，生成一份排版精美的周报：
      {{工作内容}}
    `;
    const result = parseOneClickContent(text);
    expect(result.title).toBe('智能周报生成器');
    expect(result.categoryName).toBe('工作生产力');
    expect(result.tags).toBe('周报, 总结, 办公');
    expect(result.description).toBe('快速将零散的工作记录转换成格式标准的周报。');
    expect(result.content).toBe('请根据以下提供的工作内容，生成一份排版精美的周报：\n      {{工作内容}}');
  });
});

