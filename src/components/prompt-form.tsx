'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/app/providers';

interface Category {
  id: number;
  name: string;
}

interface Prompt {
  id: number;
  title: string;
  content: string;
  description: string | null;
  categoryId: number | null;
  tags: { tag: { name: string } }[];
}

interface PromptFormProps {
  prompt: Prompt | null; // Null means create new
  categories: Category[];
  onClose: () => void;
  onSubmitSuccess: () => void;
}

export default function PromptForm({ prompt, categories, onClose, onSubmitSuccess }: PromptFormProps) {
  const { toast } = useToast();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [description, setDescription] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [tagsInput, setTagsInput] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (prompt) {
      setTitle(prompt.title);
      setContent(prompt.content);
      setDescription(prompt.description || '');
      setCategoryId(prompt.categoryId ? String(prompt.categoryId) : '');
      setTagsInput(prompt.tags.map((t) => t.tag.name).join(', '));
    } else {
      setTitle('');
      setContent('');
      setDescription('');
      setCategoryId('');
      setTagsInput('');
    }
  }, [prompt]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    setLoading(true);
    const splitTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const payload = {
      title,
      content,
      description,
      categoryId: categoryId ? parseInt(categoryId) : null,
      tags: splitTags,
    };

    try {
      const url = prompt ? `/api/prompts/${prompt.id}` : '/api/prompts';
      const method = prompt ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '保存失败');

      toast(prompt ? '修改成功' : '创建成功');
      onSubmitSuccess();
      onClose();
    } catch (err: any) {
      toast(err.message, 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-y-0 right-0 z-50 w-full max-w-lg bg-white border-l border-teal-100 shadow-2xl flex flex-col animate-slide-in">
      <div className="p-6 border-b border-teal-50 flex items-center justify-between">
        <h3 className="text-lg font-bold text-[#134E4A]">
          {prompt ? '📝 编辑提示词' : '🍋 新增提示词'}
        </h3>
        <button
          onClick={onClose}
          className="text-teal-900/60 hover:text-teal-900 font-bold text-sm cursor-pointer"
        >
          关闭
        </button>
      </div>

      <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-4">
        {/* Title */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">提示词标题</label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="例如: 智能翻译器"
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm text-[#134E4A]"
            required
          />
        </div>

        {/* Category */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">所属分类</label>
          <select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm text-[#134E4A]"
          >
            <option value="">未分类</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>
        </div>

        {/* Tags */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">标签 (逗号分隔)</label>
          <input
            type="text"
            value={tagsInput}
            onChange={(e) => setTagsInput(e.target.value)}
            placeholder="例如: 英语, 写作, 精简"
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm text-[#134E4A]"
          />
        </div>

        {/* Description */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">使用描述 / 指南 (复制时不包含)</label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="记录这个提示词的用法、适用场景等..."
            rows={3}
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm resize-none text-[#134E4A]"
          />
        </div>

        {/* Main content */}
        <div className="flex flex-col gap-1">
          <label className="text-xs font-bold text-[#134E4A]/80">
            提示词核心内容 (支持 {"{{变量}}"})
          </label>
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="请输入主要提示词内容，可以使用双大括号占位符，如：请将以下内容翻译成{{语言}}: {{内容}}"
            rows={8}
            className="px-3 py-2 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-sm resize-y font-mono text-[#134E4A]"
            required
          />
        </div>

        {/* Submit */}
        <button
          type="submit"
          disabled={loading}
          className="w-full py-3 bg-[#0D9488] hover:bg-[#14B8A6] disabled:bg-teal-200 text-white font-bold rounded-xl cursor-pointer shadow-md transition-all active:scale-95 flex items-center justify-center"
        >
          {loading ? '正在保存...' : '确认保存 🍋'}
        </button>
      </form>
    </div>
  );
}
