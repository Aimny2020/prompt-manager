'use client';

import React, { useState, useEffect } from 'react';
import { useToast } from '@/app/providers';

import { Category, Prompt } from '@/types';
import { parseOneClickContent } from '@/lib/prompt-utils';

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

  // States for one-click import
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState('');
  const [newCategoryName, setNewCategoryName] = useState('');

  useEffect(() => {
    setNewCategoryName('');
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

  const handleImportParse = () => {
    if (!importText.trim()) return;
    const parsed = parseOneClickContent(importText);
    
    if (parsed.title) setTitle(parsed.title);
    if (parsed.content) setContent(parsed.content);
    if (parsed.description) setDescription(parsed.description);
    if (parsed.tags) setTagsInput(parsed.tags);

    if (parsed.categoryName) {
      const matchedCat = categories.find(
        (c) => c.name.toLowerCase() === parsed.categoryName.toLowerCase()
      );
      if (matchedCat) {
        setCategoryId(String(matchedCat.id));
        setNewCategoryName('');
      } else {
        setCategoryId('');
        setNewCategoryName(parsed.categoryName);
      }
    }
    
    toast('识别填充成功 🍋');
    setShowImportPanel(false);
  };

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
      categoryName: newCategoryName || null,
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
        {/* 一键识别折叠面板 */}
        <div className="mb-4 bg-teal-50/50 border border-teal-100 rounded-xl overflow-hidden transition-all duration-300">
          <button
            type="button"
            onClick={() => setShowImportPanel(!showImportPanel)}
            className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-[#0D9488] hover:bg-teal-50/80 cursor-pointer transition-all outline-none"
          >
            <span className="flex items-center gap-1.5">✨ 快捷导入：通过一段话一键识别提示词字段</span>
            <span className="text-teal-500 font-mono text-[10px]">{showImportPanel ? '收起 ▲' : '展开 ▼'}</span>
          </button>
          
          {showImportPanel && (
            <div className="p-4 border-t border-teal-100 space-y-3 bg-white animate-fade-in">
              <textarea
                value={importText}
                onChange={(e) => setImportText(e.target.value)}
                placeholder={`请将带有【标签标签】的提示词文本粘贴在此处，例如：\n【标题】 英文翻译器\n【分类】 日常写作\n【标签】 翻译, 英语, 写作\n【描述】 快速进行多国语言翻译\n【内容】 请将以下内容翻译成{{目标语言}}: {{待翻译文本}}`}
                rows={6}
                className="w-full p-3 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-xs resize-none text-[#134E4A] font-mono leading-relaxed shadow-inner"
              />
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setImportText('');
                    setShowImportPanel(false);
                  }}
                  className="px-3 py-1.5 border border-teal-200 text-teal-800 text-xs font-bold rounded-lg cursor-pointer hover:bg-teal-50"
                >
                  取消
                </button>
                <button
                  type="button"
                  onClick={handleImportParse}
                  className="px-4 py-1.5 bg-[#0D9488] text-white text-xs font-bold rounded-lg cursor-pointer hover:bg-[#14B8A6] shadow-sm active:scale-95 transition-all"
                >
                  解析并填充 🍋
                </button>
              </div>
            </div>
          )}
        </div>

        {/* 新分类提醒通知 */}
        {newCategoryName && (
          <div className="px-4 py-2.5 bg-[#F0FDFA] border border-teal-100 text-xs font-bold text-[#0D9488] rounded-xl flex items-center justify-between mb-4 animate-fade-in">
            <span className="flex items-center gap-1.5">🌱 已识别到新分类：<strong className="underline">{newCategoryName}</strong> (保存时系统将自动创建此分类)</span>
            <button
              type="button"
              onClick={() => setNewCategoryName('')}
              className="text-[#134E4A]/40 hover:text-[#134E4A] font-bold text-xs cursor-pointer"
            >
              清除
            </button>
          </div>
        )}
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
