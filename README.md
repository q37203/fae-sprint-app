# FAE 8周突击 · 农机出海实战（Web + PWA）

专为海外农机自动驾驶 FAE（现场应用工程师）打造的 8 周英语与产品技术突击训练营。基于 Vite + React 19 + TypeScript + Tailwind CSS v4 + PWA 构建，离线优先、本地存储，支持桌面浏览器与手机主屏幕安装。

## 核心功能模块

1. **今日 & 路线图**：工作日（90 分钟）/ 周末（3 小时）分段学习计时器、8 周打卡与 2027 春节自动顺延、W4 / W8 里程碑自测验收。
2. **词汇闪卡（SM-2）**：A–F 6 组农机与 RTK 核心术语，支持音标、FAE 实战例句、SM-2 间隔重复算法与多口音（美/英/澳）变速 TTS。
3. **话术 & 邮件 & 出差**：20 个高频场景口语（学习/背诵双模式 + 跟读录音）、3 套可填参英文技术邮件模板、7 大出差生存英语场景。
4. **农机原理 & 排障演练**：交互式自动驾驶系统 SVG 原理图、6 大核心知识点速查、6 类高频故障分支排障模拟器（中/英/双语切换）。
5. **AI 陪练 & 卡壳本 & 录音库**：支持自有 OpenAI 兼容 / DeepSeek API Key 实时语音通话模拟，无 Key 也可参数化一键复制 Prompt；自带随身卡壳本与 IndexedDB 本地录音库。

---

## 本机开发与预览

> 环境要求：Node.js 20+（推荐 LTS 22.x）与 npm 10+。
>
> Windows PowerShell 若提示执行策略禁止运行 `npm.ps1`，请改用 `npm.cmd`（例如 `npm.cmd run dev`），或在 CMD / Git Bash 中直接运行 `npm`。

```bash
# 1. 安装依赖
npm install

# 2. 启动本机开发服务器（支持热更新）
npm run dev

# 3. 生产构建（含 TypeScript 检查与 PWA Service Worker 生成）
npm run build

# 4. 本地预览生产构建结果（含 PWA 离线缓存）
npm run preview

# 5. 运行单元测试
npm test
```

---

## 免费 HTTPS 部署指南

为确保手机端 **PWA 安装到主屏幕** 与 **浏览器麦克风录音 / 语音识别** 正常工作，强烈建议部署到以下任意免费 HTTPS 静态托管平台：

### 方案一：Vercel（推荐，1 分钟上线）

1. 将本项目推送到你的 GitHub / GitLab 仓库。
2. 打开 [Vercel](https://vercel.com) 并导入仓库。
3. 框架预设会自动识别为 **Vite**：
   - Build Command：`npm run build`
   - Output Directory：`dist`
4. 项目根目录已内置 `vercel.json`（SPA 路由回退配置），直接点击 **Deploy** 即可获得 HTTPS 网址。

### 方案二：Cloudflare Pages

1. 登录 [Cloudflare Dashboard](https://dash.cloudflare.com) → **Workers & Pages** → **Create** → **Pages** → 连接 Git 仓库。
2. 配置构建选项：
   - Framework preset：`Vite`
   - Build command：`npm run build`
   - Build output directory：`dist`
3. 点击 **Save and Deploy**，数分钟后即可通过 `*.pages.dev` HTTPS 域名访问。

### 方案三：GitHub Pages（已预置自动部署工作流）

本项目已内置 `vite.config.ts` 的 `VITE_BASE` 子路径与 PWA `start_url`/`scope` 自动适配，以及 `.github/workflows/deploy.yml` 自动部署工作流：

1. 在 GitHub 创建一个 **Public** 仓库（如 `fae-sprint-app`）并将本项目 `main` 分支推送上去。
2. 打开仓库 **Settings → Pages**，在 **Build and deployment → Source** 中选择 **GitHub Actions**。
3. 推送到 `main` 分支（或在 **Actions** 页面手动点击 **Run workflow**）后，工作流会自动以 `VITE_BASE=/<仓库名>/` 执行构建并发布到 `https://<用户名>.github.io/<仓库名>/`。

---

## 手机安装为 PWA（离线打开）

使用部署后的 **HTTPS** 链接在手机浏览器中打开本应用：

- **iOS（Safari）**：
  1. 用系统自带 **Safari** 打开网页。
  2. 点击底部工具栏中间的 **分享按钮**（方框向上箭头）。
  3. 向上滑动菜单，点击 **「添加到主屏幕」**，确认名称后点 **「添加」**。
- **Android（Chrome / Edge）**：
  1. 用 **Chrome** 或 **Edge** 打开网页。
  2. 点击浏览器弹出的「安装应用」横幅，或点击右上角菜单 `⋮` → **「添加到主屏幕 / 安装应用」**。

安装完成后即可像原生 App 一样全屏运行，并在首次加载后支持离线刷词与复习。

---

## 手机麦克风录音与语音权限说明

- 浏览器安全策略规定：**麦克风录音（`MediaRecorder`）与 Web Speech 语音输入仅在 `https://` 或本机 `http://localhost` 环境下可用**；局域网纯 `http://192.168.x.x` 访问会被浏览器拦截录音权限。
- 首次在手机端点击录音时，请在浏览器弹窗中点击 **「允许」** 访问麦克风；如误点拒绝，可在浏览器地址栏左侧图标或手机系统设置中重新开启。
- **隐私与数据安全**：所有学习进度、API Key 仅保存在你的浏览器 `localStorage` 中，录音仅保存在本机 `IndexedDB` 中，不上传至任何第三方后台服务器。建议定期在右上角「设置」抽屉中导出 JSON 备份文件。
