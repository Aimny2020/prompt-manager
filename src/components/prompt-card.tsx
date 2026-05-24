'use client';

import React, { useState } from 'react';
import { extractVariables } from '@/lib/prompt-utils';
import { useToast } from '@/app/providers';

interface Prompt {
  id: number;
  title: string;
  content: string;
  description: string | null;
  isFavorite: boolean;
  copyCount: number;
  category: { id: number; name: string } | null;
  tags: { tag: { name: string } }[];
}

interface PromptCardProps {
  prompt: Prompt;
  onEdit: (prompt: Prompt) => void;
  onDelete: (id: number) => void;
  onToggleFavorite: (id: number, current: boolean) => void;
  onOpenVariableCopy: (prompt: Prompt) => void;
}

export default function PromptCard({
  prompt,
  onEdit,
  onDelete,
  onToggleFavorite,
  onOpenVariableCopy,
}: PromptCardProps) {
  const { toast } = useToast();
  const [copied, setCopied] = useState(false);

  const variables = extractVariables(prompt.content);
  const hasVariables = variables.length > 0;

  const handleCopyClick = async () => {
    if (hasVariables) {
      onOpenVariableCopy(prompt);
      return;
    }

    try {
      await navigator.clipboard.writeText(prompt.content);
      setCopied(true);
      toast('提示词已复制！');
      
      // Update Copy count on DB
      await fetch(`/api/prompts/${prompt.id}/copy`, { method: 'POST' });
      
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      toast('复制失败', 'error');
    }
  };

  return (
    <div className="glass-card hover:border-[#14B8A6] rounded-2xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-lg duration-200 relative group">
      {/* Favorite Button */}
      <button
        onClick={() => onToggleFavorite(prompt.id, prompt.isFavorite)}
        className="absolute top-4 right-4 text-lg hover:scale-125 transition-all cursor-pointer"
      >
        {prompt.isFavorite ? '⭐️' : '☆'}
      </button>

      {/* Content Area */}
      <div className="space-y-2 pr-6">
        <div className="flex items-center gap-2">
          <h4 className="font-bold text-[#134E4A] text-lg">{prompt.title}</h4>
          {prompt.category && (
            <span className="text-[10px] font-bold bg-teal-100 text-[#0d9488] px-2 py-0.5 rounded">
              {prompt.category.name}
            </span>
          )}
        </div>

        {prompt.description ? (
          <p className="text-sm text-teal-800/70 line-clamp-3 leading-relaxed">
            {prompt.description}
          </p>
        ) : (
          <p className="text-xs text-teal-900/40 italic">暂无描述</p>
        )}

        {/* Tags */}
        {prompt.tags.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {prompt.tags.map((pt) => (
              <span
                key={pt.tag.name}
                className="text-[10px] font-semibold bg-white border border-teal-100 text-teal-700 px-1.5 py-0.5 rounded"
              >
                #{pt.tag.name}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Actions row */}
      <div className="flex items-center justify-between border-t border-teal-50/50 pt-3 mt-auto">
        <div className="flex gap-2">
          <button
            onClick={() => onEdit(prompt)}
            className="text-xs font-semibold text-[#0d9488] hover:text-[#14b8a6] cursor-pointer"
          >
            编辑
          </button>
          <button
            onClick={() => onDelete(prompt.id)}
            className="text-xs font-semibold text-rose-600 hover:text-rose-700 cursor-pointer"
          >
            删除
          </button>
        </div>

        <button
          onClick={handleCopyClick}
          className={`cursor-pointer px-4 py-2 text-xs font-bold rounded-xl shadow-sm transition-all active:scale-95 border ${
            copied
              ? 'bg-[#0D9488] border-[#0D9488] text-white'
              : 'bg-[#F97316] border-[#F97316] hover:bg-[#EA580C] text-white'
          }`}
        >
          {copied ? '✓ 已复制' : hasVariables ? '💬 填充复制' : '📋 一键复制'}
        </button>
      </div>
    </div>
  );
}
