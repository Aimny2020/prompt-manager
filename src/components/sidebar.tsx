'use client';

import React, { useState } from 'react';
import { useToast } from '@/app/providers';

interface Category {
  id: number;
  name: string;
  _count?: { prompts: number };
}

interface Tag {
  id: number;
  name: string;
}

interface SidebarProps {
  activeCategory: string | null;
  setActiveCategory: (cat: string | null) => void;
  activeTags: string[];
  toggleTag: (tag: string) => void;
  categories: Category[];
  tags: Tag[];
  refreshCategories: () => void;
}

export default function Sidebar({
  activeCategory,
  setActiveCategory,
  activeTags,
  toggleTag,
  categories,
  tags,
  refreshCategories,
}: SidebarProps) {
  const { toast } = useToast();
  const [showManage, setShowManage] = useState(false);
  const [newCatName, setNewCatName] = useState('');
  const [editingCatId, setEditingCatId] = useState<number | null>(null);
  const [editingName, setEditingName] = useState('');

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCatName.trim()) return;

    try {
      const res = await fetch('/api/categories', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newCatName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '创建失败');
      
      toast('分类创建成功');
      setNewCatName('');
      refreshCategories();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleEditCategory = async (id: number) => {
    if (!editingName.trim()) return;
    try {
      const res = await fetch(`/api/categories/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: editingName }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || '重命名失败');

      toast('分类已重命名');
      setEditingCatId(null);
      setEditingName('');
      refreshCategories();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleDeleteCategory = async (id: number) => {
    if (!confirm('确定要删除该分类吗？分类下的提示词将被归为“未分类”。')) return;
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (!res.ok) throw new Error('删除失败');

      toast('分类已删除');
      if (activeCategory === String(id)) setActiveCategory(null);
      refreshCategories();
    } catch (err: any) {
      toast(err.message, 'error');
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login';
    } catch (err) {
      toast('登出失败', 'error');
    }
  };

  return (
    <aside className="w-80 border-r border-teal-100 bg-[#E6FDF9]/50 flex flex-col h-screen overflow-hidden">
      {/* Brand Header */}
      <div className="p-6 border-b border-teal-100/50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-3xl">🍋</span>
          <span className="text-xl font-bold text-[#134E4A] tracking-wide">Lemon Prompt</span>
        </div>
      </div>

      {/* Navigation & Categories List */}
      <div className="flex-1 overflow-y-auto p-4 space-y-6 scrollbar-hide">
        {/* Basic Filters */}
        <div className="space-y-1">
          <button
            onClick={() => {
              setActiveCategory(null);
            }}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeCategory === null
                ? 'bg-[#0D9488] text-white animate-pulse-subtle'
                : 'text-teal-800 hover:bg-teal-50'
            }`}
          >
            📋 全部提示词
          </button>
          <button
            onClick={() => {
              setActiveCategory('favorite');
            }}
            className={`w-full text-left px-4 py-2.5 rounded-xl text-sm font-semibold transition-all cursor-pointer ${
              activeCategory === 'favorite'
                ? 'bg-[#0D9488] text-white'
                : 'text-teal-800 hover:bg-teal-50'
            }`}
          >
            ⭐ 星标收藏
          </button>
        </div>

        {/* Categories Section */}
        <div className="space-y-2">
          <div className="flex items-center justify-between px-2 text-xs font-bold text-[#134E4A]/60 tracking-wider">
            <span>分类管理</span>
            <button
              onClick={() => setShowManage(!showManage)}
              className="text-[#0D9488] hover:text-[#14B8A6] cursor-pointer text-xs font-semibold"
            >
              {showManage ? '完成' : '编辑'}
            </button>
          </div>

          <div className="space-y-1">
            {categories.map((cat) => (
              <div key={cat.id} className="group flex items-center justify-between gap-1 w-full">
                {editingCatId === cat.id ? (
                  <div className="flex items-center gap-1 w-full px-2">
                    <input
                      value={editingName}
                      onChange={(e) => setEditingName(e.target.value)}
                      className="flex-1 px-2 py-1 text-xs border border-teal-300 rounded outline-none focus:border-teal-500 bg-white text-[#134E4A]"
                    />
                    <button
                      onClick={() => handleEditCategory(cat.id)}
                      className="text-teal-600 font-bold text-xs cursor-pointer"
                    >
                      保存
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setActiveCategory(String(cat.id))}
                    className={`flex-1 text-left px-4 py-2 rounded-xl text-sm font-medium transition-all cursor-pointer flex items-center justify-between ${
                      activeCategory === String(cat.id)
                        ? 'bg-teal-100 text-[#0d9488] font-semibold'
                        : 'text-teal-900/80 hover:bg-teal-50/50'
                    }`}
                  >
                    <span>📁 {cat.name}</span>
                    <span className="text-xs bg-teal-50 text-[#0d9488] px-2 py-0.5 rounded-full font-bold">
                      {cat._count?.prompts || 0}
                    </span>
                  </button>
                )}

                {showManage && (
                  <div className="flex items-center gap-2 pr-2">
                    <button
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setEditingName(cat.name);
                      }}
                      className="text-xs text-teal-600 hover:underline cursor-pointer font-medium"
                    >
                      改
                    </button>
                    <button
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="text-xs text-rose-600 hover:underline cursor-pointer font-medium"
                    >
                      删
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>

          {showManage && (
            <form onSubmit={handleAddCategory} className="flex items-center gap-1 mt-2 px-2">
              <input
                type="text"
                placeholder="新增分类..."
                value={newCatName}
                onChange={(e) => setNewCatName(e.target.value)}
                className="flex-1 px-3 py-1.5 text-xs rounded border border-teal-200 bg-white outline-none focus:border-teal-500 text-[#134E4A]"
              />
              <button
                type="submit"
                className="px-3 py-1.5 bg-[#0D9488] hover:bg-[#14B8A6] text-white text-xs font-semibold rounded cursor-pointer"
              >
                +
              </button>
            </form>
          )}
        </div>

        {/* Tags Section */}
        {tags.length > 0 && (
          <div className="space-y-3">
            <span className="px-2 text-xs font-bold text-[#134E4A]/60 tracking-wider block">
              标签过滤
            </span>
            <div className="flex flex-wrap gap-1.5 p-2">
              {tags.map((tag) => {
                const isSelected = activeTags.includes(tag.name);
                return (
                  <button
                    key={tag.id}
                    onClick={() => toggleTag(tag.name)}
                    className={`cursor-pointer px-2.5 py-1 rounded-lg text-xs font-semibold transition-all border ${
                      isSelected
                        ? 'bg-[#14B8A6] border-[#14B8A6] text-white shadow-sm'
                        : 'bg-white border-teal-100 text-teal-900 hover:bg-teal-50'
                    }`}
                  >
                    #{tag.name}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Logout & Footer */}
      <div className="p-4 border-t border-teal-100/50 bg-[#E6FDF9]/30 flex items-center justify-between">
        <span className="text-xs text-teal-800/60 font-semibold">Version 1.0.0</span>
        <button
          onClick={handleLogout}
          className="cursor-pointer text-xs text-rose-600 hover:text-rose-700 font-semibold flex items-center gap-1"
        >
          🚶 退出系统
        </button>
      </div>
    </aside>
  );
}
