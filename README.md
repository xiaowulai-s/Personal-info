# 🎨 Personal Info Website - Hugo + GitHub Pages

个人介绍与经验分享的网站，采用 **Hugo** 静态站点生成器，部署到 **GitHub Pages**。

## ✨ 功能特性

- 📝 **技术博客**：发布技术文章、教程和经验分享
- 💼 **项目展示**：图文并茂的作品集展示
- 👤 **个人简历**：在线简历展示
- 🏷️ **多级分类**：支持标签和分类系统
- 💄 **粉色主题**：温暖亲和的设计风格

## 🚀 快速开始

### 1. 本地开发环境搭建

确保你已经安装 [Hugo Extended](https://gohugo.io/getting-started/installing/) (v0.128.0+)：

```bash
# Windows (Scoop)
scoop install hugo

# macOS
brew install hugo

# Linux
sudo apt install hugo
```

验证安装：
```bash
hugo version
```

### 2. 克隆仓库并进入目录

```bash
cd Personal-info
```

### 3. 添加主题

本项目使用 **LoveIt** 主题（功能全面，支持多级分类）：

```bash
mkdir themes
cd themes
git clone https://github.com/Dooy/hugo-theme-lovit.git
cd ..
```

**注意**：如果上面的链接不可用，请访问主题页面获取最新地址。

### 4. 修改配置文件

编辑 `hugo.toml`，将主题名称改为实际克隆的主题文件夹名称：

```toml
[module]
  [[module.imports]]
    path = "themes/hugo-theme-lovit"
```

### 5. 启动本地服务器

```bash
hugo server --themesDir ../..
```

在浏览器中访问：http://localhost:1313

### 6. 添加内容

参考以下路径添加你的内容：

```
content/
├── posts/          # 技术博客文章
│   └── _index.md   # 文章列表页配置
├── projects/       # 项目作品集
│   └── _index.md   # 项目列表页配置
├── tutorials/      # 经验分享教程
│   └── _index.md   # 教程列表页配置
└── pages/          # 独立页面
    ├── about.md    # 关于我
    ├── resume.md   # 个人简历
    └── contact.md  # 联系方式
```

每个文章内容开头包含 YAML Front Matter，例如：

```markdown
---
title: "我的第一篇文章"
date: 2026-11-06
draft: false
tags: ["技术", "前端"]
categories: ["Web 开发", "React"]
description: "这是一篇关于 React 的学习笔记"
---

这里是文章正文...
```

## 🌐 部署到 GitHub Pages

### 方式一：GitHub Actions（推荐）

1. **创建或更新远程仓库**

```bash
git remote add origin https://github.com/xiaowulai-s/Personal-info.git
git branch -M main
git push -u origin main
```

2. **添加 GitHub Actions**

在你的工作区 `.qoder/github-actions/deploy.yml` 目录下创建：

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches:
      - main
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: "pages"
  cancel-in-progress: false

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - name: Checkout
        uses: actions/checkout@v4
        with:
          submodules: true
          fetch-depth: 0
      
      - name: Setup Hugo
        uses: peaceiris/actions-hugo@v3
        with:
          hugo-version: 'latest'
      
      - name: Build
        run: hugo --minify
      
      - name: Upload artifact
        uses: actions/upload-pages-artifact@v3
        with:
          path: ./public
      
      - name: Deploy to GitHub Pages
        id: deployment
        uses: actions/deploy-pages@v4
```

3. **配置 GitHub Pages**

访问你的仓库的 Settings → Pages → Deployment → GitHub Actions

### 方式二：手动构建

```bash
# 构建静态文件
hugo

# 将 public 目录上传到 gh-pages 分支
git subtree add --prefix=public -b gh-pages main --force
git push origin gh-pages
```

## 🎨 自定义主题（粉色系）

在 `assets/scss/custom.scss` 中添加你的自定义样式：

```scss
$theme-color: #ffb6c1;  // 浅粉色主色调
$text-color: #333333;
$background-color: #fff0f5;  // 淡粉色背景
```

## 📂 项目结构

```
Personal-info/
├── content/           # Markdown 内容文件
├── data/             # 数据文件（JSON, TOML）
├── layouts/          # 自定义模板
├── static/           # 静态资源（图片、CSS）
├── themes/           # Hugo 主题
├── config.toml       # 主配置文件
└── hugo.toml         # 配置文件（新格式）
```

## 🔗 相关链接

- [Hugo 官方文档](https://gohugo.io/getting-started/quick-start/)
- [LoveIt 主题文档](https://loveit.pro/docs/)
- [GitHub Pages 部署指南](https://docs.github.com/pages/getting-started-with-github-pages/publishing-with-github-pages)

## 📝 License

MIT License
