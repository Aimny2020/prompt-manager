'use client';

import React, { useState, useEffect } from 'react';
import { extractVariables, copyTextToClipboard } from '@/lib/prompt-utils';
import { useToast } from '@/app/providers';

interface CopyDialogProps {
  prompt: { id: number; title: string; content: string } | null;
  onClose: () => void;
  onCopied: () => void;
}

export default function CopyDialog({ prompt, onClose, onCopied }: CopyDialogProps) {
  const { toast } = useToast();
  const [variables, setVariables] = useState<string[]>([]);
  const [values, setValues] = useState<Record<string, string>>({});
  const [compiled, setCompiled] = useState('');

  useEffect(() => {
    if (prompt) {
      const vars = extractVariables(prompt.content);
      setVariables(vars);
      const initialValues: Record<string, string> = {};
      vars.forEach((v) => {
        initialValues[v] = '';
      });
      setValues(initialValues);
    }
  }, [prompt]);

  useEffect(() => {
    if (!prompt) return;
    let text = prompt.content;
    variables.forEach((v) => {
      const replValue = values[v] || `[${v}]`;
      text = text.split(`{{${v}}}`).join(replValue);
    });
    setCompiled(text);
  }, [values, prompt, variables]);

  if (!prompt) return null;

  const handleInputChange = (variable: string, val: string) => {
    setValues((prev) => ({ ...prev, [variable]: val }));
  };

  const handleCopy = async () => {
    const success = await copyTextToClipboard(compiled);
    if (success) {
      toast('变量替换成功并复制！');
      
      // Update usage count
      await fetch(`/api/prompts/${prompt.id}/copy`, { method: 'POST' });
      onCopied();
      onClose();
    } else {
      toast('复制到剪切板失败', 'error');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-teal-900/10 backdrop-blur-sm p-4 animate-fade-in">
      <div className="w-full max-w-lg bg-white rounded-2xl border border-teal-100 shadow-2xl p-6 space-y-6">
        <div className="flex items-center justify-between border-b border-teal-50 pb-3">
          <h3 className="text-lg font-bold text-[#134E4A]">🍋 填充参数并复制</h3>
          <button
            onClick={onClose}
            className="text-teal-900/60 hover:text-teal-900 font-bold text-sm cursor-pointer"
          >
            关闭
          </button>
        </div>

        {/* Input Form Fields */}
        <div className="space-y-3">
          {variables.map((variable) => (
            <div key={variable} className="space-y-1 flex flex-col">
              <label className="text-xs font-bold text-[#134E4A]/80">参数: {variable}</label>
              <input
                type="text"
                value={values[variable] || ''}
                onChange={(e) => handleInputChange(variable, e.target.value)}
                placeholder={`请输入 ${variable}`}
                className="px-3 py-2 text-sm border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] focus:ring-1 focus:ring-teal-100 bg-white text-[#134E4A]"
              />
            </div>
          ))}
        </div>

        {/* Compiled Live Preview */}
        <div className="space-y-2">
          <span className="text-xs font-bold text-[#134E4A]/60">实时预览效果</span>
          <div className="p-4 bg-teal-50/50 rounded-xl border border-teal-100 text-sm text-[#134E4A] max-h-48 overflow-y-auto whitespace-pre-wrap font-mono">
            {compiled}
          </div>
        </div>

        {/* Actions */}
        <button
          onClick={handleCopy}
          className="w-full py-3 bg-[#F97316] hover:bg-[#EA580C] text-white font-bold rounded-xl cursor-pointer shadow-md transition-all active:scale-95 text-center flex items-center justify-center"
        >
          📋 复制编译内容
        </button>
      </div>
    </div>
  );
}
