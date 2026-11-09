# 🚀 Personal Info Website - 快速开始指南

## 📋 目录

1. [环境检查](#1-环境检查)
2. [安装 Hugo 主题](#2-安装 hugo 主题)
3. [本地开发](#3-本地开发)
4. [内容管理](#4-内容管理)
5. [部署上线](#5-部署上线)

---

## 1️⃣ 环境检查

### 验证 Hugo 安装

```bash
cd "G:\Demo\Personal info"
hugo version
```

应该显示类似输出：
```
Hugo Static Site Generator v0.128.0 windows/amd64 BuildDate: xxxxx
```

### ❓ 没有安装 Hugo？

#### Windows 用户（推荐方式）

**方式 A - Scoop（最简单）**
```powershell
scoop install hugo
```

**方式 B - Chocolatey**
```powershell
choco install hugo -y
```

**方式 C - 手动下载**
1. 访问：https://github.com/gohugoio/hugo/releases
2. 下载 `hugo_extended_0.x.x-windows-64bit.zip`
3. 解压后，将文件夹添加到系统 PATH

**方式 D - NPM**（不推荐但可用）
```powershell
npm install @gohugoio/hugo
```

---

## 2️⃣ 安装 Hugo 主题

### 克隆 LoveIt 主题

```bash
cd themes
git clone https://github.com/Dooy/hugo-theme-lovit.git
cd ..
```

如果上面的仓库不可用，可以改用以下替代主题之一：

#### 选项 A - PaperLight（更简洁）
```bash
cd themes
git clone https://github.com/CaiJimmy/hugo-theme-paper-light.git
```

然后在 `hugo.toml` 中修改 theme 名称

#### 选项 B - PaperMod（性能最优）
```bash
cd themes
git clone https://github.com/adityatelange/hugo-PaperMod.git
```

在 `hugo.toml` 中修改为：
```toml
theme = ["hugo-PaperMod"]
```

---

## 3️⃣ 本地开发

### 启动 Hugo 开发服务器

```bash
# 进入项目目录
cd "G:\Demo\Personal info"

# 使用主题目录配置启动
hugo server --themesDir ../.. --buildDrafts
```

成功后会看到：
```
Web Server is available in http://localhost:1313/ (bind address 127.0.0.1)
Content Directory located in G:\Demo\Personal info/content
```

### 在浏览器中打开
访问：http://localhost:1313

---

## 4️⃣ 内容管理

### 添加新文章

#### 技术博客
```bash
# 创建新文章文件
echo "---
title: \"你的文章标题\"
date: $(date +%Y-%m-%d)
draft: false
tags: [\"标签 1\", \"标签 2\"]
categories: [\"分类 1\", \"分类 2\"]
description: \"这是文章描述\"
---

这里是文章内容...
" > content/posts/your-article.md
```

#### 项目展示
```bash
echo "---
title: \"我的项目\"
date: $(date +%Y-%m-%d)
draft: false
tags: [\"React\", \"前端\"]
categories: [\"项目展示\"]
description: \"项目描述\"
---

这里是项目介绍...
" > content/projects/your-project.md
```

#### 经验分享教程
```bash
echo "---
title: \"教程标题\"
date: $(date +%Y-%m-%d)
draft: false
tags: [\"React\", \"教程\"]
categories: [\"框架教程\", \"前端\"]
description: \"教程描述\"
---

这里是教程内容...
" > content/tutorials/your-tutorial.md
```

### 编辑现有内容

所有文章都存放在 `content/` 目录下：

```
content/
├── posts/          # 技术博客文章
├── projects/       # 项目作品集
├── tutorials/      # 经验分享教程
└── pages/          # 独立页面
    ├── about.md    # 关于我
    ├── resume.md   # 个人简历
    └── contact.md  # 联系方式
```

每个 Markdown 文件开头的 YAML Front Matter 控制页面的元数据。

---

## 5️⃣ 部署上线

### GitHub Pages 自动化部署

#### 步骤 1: 推送代码到 GitHub

```bash
# 初始化 Git（如果还没有）
git init

# 添加远程仓库
git remote add origin https://github.com/xiaowulai-s/Personal-info.git

# 提交所有更改
git add .

# 首次提交
git commit -m "Initial commit: Personal website setup with Hugo"

# 推送分支并重命名为 main
git branch -M main

# 推送到远程
git push -u origin main
```

#### 步骤 2: 启用 GitHub Actions

GitHub 已经为你创建了 `.github/workflows/deploy.yml` 文件。

当你的代码推送到 `main` 分支时，GitHub Actions 会自动：
1. 构建静态网站
2. 部署到 GitHub Pages

#### 步骤 3: 配置 GitHub Pages

1. 访问：https://github.com/xiaowulai-s/Personal-info/settings/pages
2. Source: 选择 **"GitHub Actions"**
3. 保存后，等待几分钟

#### 步骤 4: 查看效果

访问：
- 测试地址：https://xiaowulai-s.github.io/Personal-info/
- 你的主页：https://xiaowulai-s.github.io/ （如果已设置自定义域名）

---

## 🎨 自定义主题颜色

要修改粉色主题的颜色，编辑：

`static/css/custom.css`

修改这些变量：

```css
:root {
    --primary-color: #ffb6c1;      /* 主色调 */
    --primary-dark: #ff9eb0;       /* 深色变体 */
    --accent-color: #ff69b4;       /* 强调色 */
}
```

然后重新运行 `hugo server` 即可看到变化。

---

## 📝 常用命令

```bash
# 本地开发
hugo server --themesDir ../.. --buildDrafts

# 仅构建（不启动服务器）
hugo --minify

# 构建并预览
hugo && hugo server --forceStaticDir

# 清理构建缓存
rm -rf public/*
hugo

# 查看站点统计信息
hugo --verbose
```

---

## ❓ 常见问题

### Q: Hugo 命令找不到
A: 确保 Hugo 已添加到系统 PATH 环境变量，或重启终端/PowerShell

### Q: 主题加载失败
A: 检查 `themes/` 目录下是否正确克隆了主题文件夹

### Q: 某些文章不显示
A: 检查文章的 `draft` 字段是否为 `false`，或添加 `--buildDrafts` 参数

### Q: CSS 样式不生效
A: 确保 `static/` 目录下有 `css/custom.css` 文件

### Q: 部署后无法访问
A: 等待 GitHub Actions 完成部署（通常需要 1-3 分钟），然后刷新页面

---

## 📚 更多信息

- **Hugo 官方文档**: https://gohugo.io/getting-started/quick-start/
- **LoveIt 主题文档**: https://loveit.pro/docs/
- **GitHub Pages 指南**: https://docs.github.com/pages/

---

## 💬 下一步

你已经完成了初始设置！现在是时候：

1. ✅ 修改 `README.md` 中的个人信息
2. ✅ 更新 `hugo.toml` 中的网站信息
3. ✅ 添加你自己的文章和项目
4. ✅ 定制粉色主题到最喜欢的色调
5. ✅ 部署到 GitHub Pages 并分享链接！

祝你玩得开心！🎉
