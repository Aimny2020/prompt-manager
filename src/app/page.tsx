'use client';

import React, { useState, useEffect } from 'react';
import Sidebar from '@/components/sidebar';
import PromptCard from '@/components/prompt-card';
import PromptForm from '@/components/prompt-form';
import CopyDialog from '@/components/copy-dialog';
import { useToast } from '@/app/providers';

import { Category, Tag, Prompt } from '@/types';

export default function Dashboard() {
  const { toast } = useToast();
  const [categories, setCategories] = useState<Category[]>([]);
  const [tags, setTags] = useState<Tag[]>([]);
  const [prompts, setPrompts] = useState<Prompt[]>([]);

  // States for query filters
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [activeTags, setActiveTags] = useState<string[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');

  // Popup triggers
  const [editingPrompt, setEditingPrompt] = useState<Prompt | null>(null);
  const [showCreate, setShowCreate] = useState(false);
  const [copyingPrompt, setCopyingPrompt] = useState<Prompt | null>(null);

  const fetchCategories = async () => {
    try {
      const res = await fetch('/api/categories');
      if (res.ok) setCategories(await res.json());
    } catch (e) {}
  };

  const fetchTags = async () => {
    try {
      const res = await fetch('/api/tags');
      if (res.ok) setTags(await res.json());
    } catch (e) {}
  };

  const fetchPrompts = async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.append('search', search);
      
      if (activeCategory && activeCategory !== 'favorite') {
        params.append('category', activeCategory);
      }
      
      if (activeTags.length > 0) {
        params.append('tags', activeTags.join(','));
      }
      
      params.append('sort', sort);

      const res = await fetch(`/api/prompts?${params.toString()}`);
      if (res.ok) {
        let list = await res.json();
        if (activeCategory === 'favorite') {
          list = list.filter((p: Prompt) => p.isFavorite);
        }
        setPrompts(list);
      }
    } catch (e) {}
  };

  useEffect(() => {
    fetchCategories();
    fetchTags();
  }, []);

  useEffect(() => {
    fetchPrompts();
  }, [activeCategory, activeTags, search, sort]);

  const toggleTag = (tagName: string) => {
    setActiveTags((prev) =>
      prev.includes(tagName) ? prev.filter((t) => t !== tagName) : [...prev, tagName]
    );
  };

  const handleToggleFavorite = async (id: number, current: boolean) => {
    try {
      const res = await fetch(`/api/prompts/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ isFavorite: !current }),
      });
      if (res.ok) {
        fetchPrompts();
        toast(!current ? '已标记收藏' : '已取消收藏');
      }
    } catch (e) {}
  };

  const handleDelete = async (id: number) => {
    if (!confirm('确定要删除这个提示词吗？')) return;
    try {
      const res = await fetch(`/api/prompts/${id}`, { method: 'DELETE' });
      if (res.ok) {
        toast('提示词已删除');
        fetchPrompts();
        fetchCategories();
        fetchTags();
      }
    } catch (e) {}
  };

  return (
    <div className="flex h-screen bg-[#F0FDFA] font-sans text-[#134E4A] overflow-hidden">
      <Sidebar
        activeCategory={activeCategory}
        setActiveCategory={setActiveCategory}
        activeTags={activeTags}
        toggleTag={toggleTag}
        categories={categories}
        tags={tags}
        refreshCategories={fetchCategories}
      />

      <main className="flex-1 flex flex-col h-screen overflow-hidden">
        {/* Search bar & Create action */}
        <header className="p-6 border-b border-teal-100 bg-white/40 flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-xl">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-teal-600">🔍</span>
            <input
              type="text"
              placeholder="搜索提示词标题、内容、使用说明..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-12 pr-4 py-3 rounded-2xl border border-teal-100 bg-white/90 outline-none text-sm focus:ring-2 focus:ring-teal-100 focus:border-[#0D9488] shadow-sm transition-all text-[#134E4A]"
            />
          </div>
          <button
            onClick={() => setShowCreate(true)}
            className="cursor-pointer bg-[#0D9488] hover:bg-[#14B8A6] text-white px-5 py-3 rounded-2xl text-sm font-bold shadow-md transition-all active:scale-95 flex items-center gap-2"
          >
            🍋 新增提示词
          </button>
        </header>

        {/* Toolbar & Grid wrapper */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#134E4A]/60">
              共找到 {prompts.length} 个提示词
            </span>
            <div className="flex items-center gap-2">
              <span className="text-xs text-[#134E4A]/60 font-semibold">排序规则:</span>
              <select
                value={sort}
                onChange={(e) => setSort(e.target.value)}
                className="px-3 py-1.5 bg-white border border-teal-100 rounded-xl text-xs outline-none focus:border-teal-400 font-semibold cursor-pointer text-[#134E4A]"
              >
                <option value="newest">最新添加</option>
                <option value="popular">最常用</option>
                <option value="alpha">首字母</option>
              </select>
            </div>
          </div>

          {prompts.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
              {prompts.map((prompt: Prompt) => (
                <PromptCard
                  key={prompt.id}
                  prompt={prompt}
                  onEdit={setEditingPrompt}
                  onDelete={handleDelete}
                  onToggleFavorite={handleToggleFavorite}
                  onOpenVariableCopy={setCopyingPrompt}
                />
              ))}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center py-20 text-center space-y-3">
              <span className="text-5xl">🌱</span>
              <p className="font-bold text-teal-800">提示词花园空空如也</p>
              <p className="text-xs text-teal-900/60">快去新建你的第一个柠檬提示词吧！</p>
            </div>
          )}
        </div>
      </main>

      {/* Popups & Drawers */}
      {(showCreate || editingPrompt) && (
        <PromptForm
          prompt={editingPrompt}
          categories={categories}
          onClose={() => {
            setShowCreate(false);
            setEditingPrompt(null);
          }}
          onSubmitSuccess={() => {
            fetchPrompts();
            fetchCategories();
            fetchTags();
          }}
        />
      )}

      {copyingPrompt && (
        <CopyDialog
          prompt={copyingPrompt}
          onClose={() => setCopyingPrompt(null)}
          onCopied={fetchPrompts} // Refresh count ranking
        />
      )}
    </div>
  );
}
