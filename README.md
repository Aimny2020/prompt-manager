# 🍃 Lemon Prompt (柠檬提示词)

![Node](https://img.shields.io/badge/node-%3E%3D20.0.0-brightgreen.svg)
![Next.js](https://img.shields.io/badge/Next.js-16.2.6-blue.svg)
![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8.svg)
![Prisma](https://img.shields.io/badge/Prisma-7.8.0-16a34a.svg)
![SQLite](https://img.shields.io/badge/SQLite-3-003b57.svg)
![License](https://img.shields.io/badge/license-MIT-blue.svg)

`Lemon Prompt` 是一款专为提示词管理设计的轻量级、自托管 Web 应用。项目整体采用清新怡人的 **“提示词花园”（Prompt Garden）** 浅绿/青色系设计，具有极简的卡片布局、高效的过滤逻辑以及强大的动态模版变量解析功能，完美解决日常提示词杂乱、不易查找、手动修改占位符繁琐等痛点。

---

## 📖 目录
- [✨ 功能特性](#-功能特性)
- [🛠️ 技术栈与架构](#%EF%B8%8F-技术栈与架构)
- [📁 项目目录结构](#-项目目录结构)
- [⚙️ 环境配置](#%EF%B8%8F-环境配置)
- [🚀 快速开始](#-快速开始)
  - [本地开发模式](#本地开发模式)
  - [Docker 容器化部署](#docker-容器化部署)
- [🧪 单元测试](#-单元测试)
- [🔗 API 接口参考](#-api-接口参考)
- [🤝 贡献指南](#-贡献指南)
- [📄 开源协议](#-开源协议)

---

## ✨ 功能特性

* 🎨 **“提示词花园”精美视觉**：深度定制的浅绿色系（基于 Tailwind Teal 调色板），搭配温暖橙色（Orange）的高对比度复制按钮。支持精致的玻璃拟物化卡片与微交互动画，专为喜爱明亮、清爽界面的用户设计（无暗黑模式）。
* 🔑 **密码验证与会话拦截**：简单可靠的单用户密码访问，基于 JWT 实现。配合 Next.js 16 最新的 `src/proxy.ts` 规范进行路由拦截守卫，确保隐私与数据安全。
* 🗂️ **扁平化分类与标签云**：分类、标签独立管理并带有**数量统计计数器**，点击即可快速进行跨维度联合筛选，瞬间定位所需提示词。
* 📝 **动态占位符模版解析**：系统会自动提取提示词中的 `{{变量名}}` 占位符。点击复制时，会右侧滑出模版抽屉，允许用户实时输入变量内容并展示**实时渲染预览**，一键复制替换后的最终文本。
* 📈 **复制次数统计**：系统在用户点击复制时自动记录该提示词的复制次数，直观呈现最常用、最高频的提示词。
* 🐳 **多阶段 Standalone Docker 构建**：利用 Next.js 独立包输出（Standalone Mode）大幅度精简镜像体积。数据卷持久化存储 SQLite 数据库，并默认采用**清华源 NPM 镜像**，让 Docker 构建速度飞快、坚固且稳定。

---

## 🛠️ 技术栈与架构

* **核心框架**：Next.js 16.2.6 (App Router + Turbopack Compiler)
* **前端渲染**：React 19.2.4 & React DOM
* **样式系统**：Tailwind CSS v4 (使用 `@tailwindcss/postcss` 预编译) & Lucide Icons
* **数据库/ORM**：Prisma v7.8.0 & `@prisma/adapter-better-sqlite3`（运行时性能极佳的 SQLite 原生驱动）
* **测试工具**：Vitest 4.1.7 (高速单元测试运行器)
* **会话鉴权**：Jose 6.2.3 (无依赖的高性能 JWT 签名/验证库)
* **部署平台**：Docker & Docker Compose

---

## 📁 项目目录结构

```text
lemon-prompt/
├── .agents/               # 智能代理技能与上下文（已通过测试过滤）
├── prisma/
│   ├── schema.prisma      # Prisma 数据库结构定义
│   └── dev.db             # 本地开发 SQLite 数据库（自动生成，已忽略）
├── src/
│   ├── app/               # Next.js App Router 路由与 API
│   │   ├── api/           # API 端点层 (Auth, Categories, Tags, Prompts)
│   │   ├── login/         # 登录页面
│   │   ├── page.tsx       # 仪表盘主页
│   │   ├── layout.tsx     # 全局模版与根布局
│   │   └── providers.tsx  # 全局 UI 状态与 Toast 服务提供商
│   ├── components/        # 页面 UI 组件
│   │   ├── sidebar.tsx    # 侧边栏过滤与分类云
│   │   ├── prompt-card.tsx# 提示词卡片组件
│   │   ├── prompt-form.tsx# 提示词增删改侧边滑动表单 Drawer
│   │   └── copy-dialog.tsx# 动态模版变量填表复制 Modal
│   ├── lib/               # 工具函数与共享逻辑
│   │   ├── __tests__/     # 单元测试用例
│   │   ├── auth.ts        # 密码加密与 JWT 校验
│   │   ├── db.ts          # Prisma Client 适配器初始化
│   │   └── prompt-utils.ts# 提示词占位符正则解析器
│   ├── types/             # TypeScript 全局类型声明
│   │   └── index.ts
│   └── proxy.ts           # Next.js 16 路由守卫代理文件
├── Dockerfile             # 容器多阶段 Standalone 构建配置
├── docker-compose.yml     # Docker 容器编排定义
├── next.config.ts         # Next.js 配置文件 (Standalone 输出)
├── prisma.config.ts       # Prisma 7 配置文件 (多环境连接适配)
├── tsconfig.json          # TypeScript 编译配置
└── package.json           # 项目元数据与依赖定义
```

---

## ⚙️ 环境配置

项目支持通过根目录下的 `.env` 文件或容器环境变量来进行灵活配置：

| 环境变量名 | 说明 | 默认值 |
| :--- | :--- | :--- |
| `ADMIN_PASSWORD` | 管理员登录面板的验证密码 | `lemon` |
| `JWT_SECRET` | JWT Token 签名的密钥（建议在生产环境更改，不少于32字符） | `lemon-prompt-super-secret-key-at-least-32-chars-long` |
| `DATABASE_URL` | SQLite 数据库连接路径 | `file:./dev.db` (容器内为 `file:/app/prisma/dev.db`) |
| `PORT` | 服务启动端口（Docker容器内） | `3000` |

---

## 🚀 快速开始

### 本地开发模式

#### 1. 克隆并安装依赖
```bash
git clone <your-repository-url>
cd prompt-manager
npm install
```

#### 2. 生成 Prisma 客户端并初始化数据库
```bash
npx prisma db push
```

#### 3. 运行本地开发服务器
```bash
npm run dev
```
打开浏览器访问 `http://localhost:3000` 即可看到主页。如未登录会被重定向到 `/login`。输入您在环境配置中指定的 `ADMIN_PASSWORD`（默认 `lemon`）即可登录。

---

### Docker 容器化部署

本项目提供了优化的多阶段构建 `Dockerfile`，且构建阶段支持 **NPM 清华源高速镜像**。

#### 1. 一键构建并启动
在项目根目录下执行：
```bash
docker compose up -d --build
```

#### 2. 动态定制镜像源
如果在构建时需要修改镜像源或使用其他源（例如国内其它镜像），可以通过传入 `--build-arg NPM_REGISTRY` 参数实现：
```bash
# 使用清华源（默认值）
docker compose build --build-arg NPM_REGISTRY=https://mirrors.tuna.tsinghua.edu.cn/npm/

# 或临时使用阿里源/官方源
docker compose build --build-arg NPM_REGISTRY=https://registry.npmmirror.com/
```

#### 3. 持久化与备份
数据库文件将被自动挂载并持久化保存在宿主机的 `./data` 目录下。备份或迁移时，只需拷贝 `./data/dev.db` 即可。

---

## 🧪 单元测试

项目集成了 `Vitest` 用于运行单元测试。所有的单元测试均位于 `src/lib/__tests__` 下，覆盖了密码加密解密、JWT 会话验证、提示词变量解析等核心逻辑。

运行测试命令：
```bash
npm test
```

---

## 🔗 API 接口参考

在通过 `proxy.ts` 代理守卫的前提下，所有的 API 端点均需携带合法的 JWT Cookie。

| 请求方法 | 路径 | 功能描述 |
| :--- | :--- | :--- |
| `POST` | `/api/auth/login` | 单用户密码登录，成功则下发 HttpOnly Cookie |
| `POST` | `/api/auth/logout` | 登出并销毁 Cookie 会话 |
| `GET` / `POST` | `/api/categories` | 查询所有分类（含提示词计数） / 新建分类 |
| `DELETE` | `/api/categories/[id]` | 删除指定分类 |
| `GET` | `/api/tags` | 查询所有标签（含提示词计数） |
| `GET` / `POST` | `/api/prompts` | 查询所有/符合过滤条件的提示词 / 新建提示词 |
| `PUT` / `DELETE` | `/api/prompts/[id]` | 编辑指定提示词 / 删除指定提示词 |
| `POST` | `/api/prompts/[id]/copy` | 记录一次提示词的复制操作（次数递增 +1） |

---

## 🤝 贡献指南

1. Fork 本仓库。
2. 新建您的特性分支：`git checkout -b feat/amazing-feature`
3. 提交您的修改：`git commit -m 'feat: add some amazing feature'`
4. 推送到远程分支：`git push origin feat/amazing-feature`
5. 开启一个 Pull Request。

---

## 📄 开源协议

本项目基于 **[MIT License](LICENSE)** 协议开源。可自由用于个人学习、商用及私有部署。如有帮助，欢迎 Star 支持！⭐
