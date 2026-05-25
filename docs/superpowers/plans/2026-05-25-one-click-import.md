# 一键识别提示词功能实现计划 (One-click Recognition Implementation Plan)

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现一键识别提示词字段的快捷导入功能，支持自动填充表单以及自动在后端创建未注册的分类。

**Architecture:** 前端由 `PromptForm` 顶部折叠的识别输入框与正则解析器组成，解析后的数据同步填充至表单状态；后端通过扩展 `POST` / `PUT` API，利用 Prisma 的 `upsert` 对不存在的分类执行智能创建。

**Tech Stack:** Next.js 16 (React 19), Prisma 7, SQLite, Vitest

---

### Task 1: 编写正则解析器及单元测试 (前端工具函数与测试)

**Files:**
- Modify: `src/lib/prompt-utils.ts`
- Modify: `src/lib/__tests__/prompt-utils.test.ts`

- [ ] **Step 1: 在测试文件中编写一键识别解析的测试用例**
  修改 `src/lib/__tests__/prompt-utils.test.ts` 并追加如下测试代码：
  ```typescript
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
      expect(result.content).toBe('请根据以下提供的工作内容，生成一份排版精美的周报：\n        {{工作内容}}');
    });
  });
  ```

- [ ] **Step 2: 运行测试以确保失败**
  运行：`.\node_modules\.bin\vitest run src/lib/__tests__/prompt-utils.test.ts`
  预期：FAIL（`parseOneClickContent` is not defined）

- [ ] **Step 3: 在 `src/lib/prompt-utils.ts` 中实现核心正则匹配逻辑**
  在 `src/lib/prompt-utils.ts` 中追加导出：
  ```typescript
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
  ```

- [ ] **Step 4: 在测试文件中导入该函数并验证测试通过**
  在 `src/lib/__tests__/prompt-utils.test.ts` 顶部导入 `parseOneClickContent` 并重新运行测试：
  运行：`.\node_modules\.bin\vitest run src/lib/__tests__/prompt-utils.test.ts`
  预期：PASS

- [ ] **Step 5: 提交代码**
  运行：
  ```bash
  git add src/lib/prompt-utils.ts src/lib/__tests__/prompt-utils.test.ts
  git commit -m "feat: add parseOneClickContent parser and unit tests"
  ```

---

### Task 2: 升级后端 API 以支持智能分类 Upsert

**Files:**
- Modify: `src/app/api/prompts/route.ts`
- Modify: `src/app/api/prompts/[id]/route.ts`

- [ ] **Step 1: 修改新建提示词接口 (POST)**
  在 `src/app/api/prompts/route.ts` 中，增加 `categoryName` 支持。若不存在该分类，则自动使用 Prisma 创建：
  ```typescript
  // 修改后对应的 POST 逻辑片段 (找到 db.prompt.create 部分并应用)：
  const body = await request.json();
  const { title, content, description, categoryId, categoryName, tags = [] } = body;

  let finalCategoryId = categoryId ? parseInt(categoryId) : null;
  if (!finalCategoryId && categoryName?.trim()) {
    const category = await db.category.upsert({
      where: { name: categoryName.trim() },
      update: {},
      create: { name: categoryName.trim() },
    });
    finalCategoryId = category.id;
  }
  // 在 db.prompt.create 的 data 中使用 finalCategoryId：
  // categoryId: finalCategoryId,
  ```

- [ ] **Step 2: 修改编辑提示词接口 (PUT)**
  在 `src/app/api/prompts/[id]/route.ts` 中，对 `categoryName` 字段做同样的适配：
  ```typescript
  // 修改后对应的 PUT 逻辑片段 (在 params 下的解析准备阶段)：
  const { title, content, description, categoryId, categoryName, tags = [], isFavorite } = body;

  let finalCategoryId = categoryId !== undefined ? (categoryId ? parseInt(categoryId) : null) : undefined;
  if (categoryName?.trim()) {
    const category = await db.category.upsert({
      where: { name: categoryName.trim() },
      update: {},
      create: { name: categoryName.trim() },
    });
    finalCategoryId = category.id;
  }

  // 随后在 updateData 中赋值：
  // if (finalCategoryId !== undefined) updateData.categoryId = finalCategoryId;
  ```

- [ ] **Step 3: 运行已有单元测试进行回归测试**
  运行：`.\node_modules\.bin\vitest run`
  预期：PASS (8个测试全部通过)

- [ ] **Step 4: 提交代码**
  运行：
  ```bash
  git add src/app/api/prompts/route.ts src/app/api/prompts/[id]/route.ts
  git commit -m "feat: upgrade prompt POST/PUT endpoints to support dynamic categoryName upsert"
  ```

---

### Task 3: 改造前端提示词表单以呈现一键识别面板

**Files:**
- Modify: `src/components/prompt-form.tsx`

- [ ] **Step 1: 导入解析函数并设计折叠面板状态**
  在 `src/components/prompt-form.tsx` 顶部导入 `parseOneClickContent`，并在组件内添加一键输入和面板展开状态：
  ```typescript
  import { parseOneClickContent } from '@/lib/prompt-utils';
  // 在组件 PromptForm 内部：
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [importText, setImportText] = useState('');
  const [newCategoryName, setNewCategoryName] = useState(''); // 用于记录并向后端传递待创建的新分类
  ```

- [ ] **Step 2: 编写一键识别解析的填充 Handler**
  在 `PromptForm` 内部添加一键填充逻辑，解析出的内容匹配已有分类，匹配不到则保存至 `newCategoryName`：
  ```typescript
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
  ```

- [ ] **Step 3: 修改表单提交载荷，将 `newCategoryName` 传递至后端**
  在 `PromptForm` 内部的 `handleSubmit` 提交载荷中加入 `categoryName`：
  ```typescript
  const payload = {
    title,
    content,
    description,
    categoryId: categoryId ? parseInt(categoryId) : null,
    categoryName: newCategoryName || null, // 👈 传递给后端智能 upsert
    tags: splitTags,
  };
  ```

- [ ] **Step 4: 渲染一键识别 UI 板块**
  在 `PromptForm` 的 `<form>` 顶部（第96行之前）渲染这一块清爽现代的 UI：
  ```tsx
  {/* 一键导入面板入口 */}
  <div className="mb-4 bg-teal-50/50 border border-teal-100 rounded-xl overflow-hidden transition-all duration-300">
    <button
      type="button"
      onClick={() => setShowImportPanel(!showImportPanel)}
      className="w-full px-4 py-2 flex items-center justify-between text-xs font-bold text-[#0D9488] hover:bg-teal-50 cursor-pointer transition-all"
    >
      <span>✨ 快捷导入：通过一段话一键识别提示词字段</span>
      <span>{showImportPanel ? '收起 ▲' : '展开 ▼'}</span>
    </button>
    
    {showImportPanel && (
      <div className="p-4 border-t border-teal-100 space-y-3 bg-white animate-fade-in">
        <textarea
          value={importText}
          onChange={(e) => setImportText(e.target.value)}
          placeholder={`请将带有【标签标签】的提示词文本粘贴在此处，例如：\n【标题】英文翻译器\n【分类】日常写作\n【内容】请将以下翻译为英文：{{内容}}`}
          rows={5}
          className="w-full p-3 border border-teal-200 rounded-xl outline-none focus:border-[#0D9488] bg-white text-xs resize-none text-[#134E4A] font-mono leading-relaxed"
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

  {/* 如果识别出新分类，展示温和的自动创建提示 */}
  {newCategoryName && (
    <div className="px-4 py-2.5 bg-[#F0FDFA] border border-teal-100 text-xs font-bold text-[#0D9488] rounded-xl flex items-center justify-between mb-4">
      <span>🌱 已识别到新分类：<strong className="underline">{newCategoryName}</strong> (保存时系统将自动创建此分类)</span>
      <button
        type="button"
        onClick={() => setNewCategoryName('')}
        className="text-[#134E4A]/40 hover:text-[#134E4A] font-bold"
      >
        清除
      </button>
    </div>
  )}
  ```

- [ ] **Step 5: 提交代码**
  运行：
  ```bash
  git add src/components/prompt-form.tsx
  git commit -m "feat: implement collapsible one-click import UI and state filling in PromptForm"
  ```
