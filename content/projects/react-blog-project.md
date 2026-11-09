---
title: "React 个人博客项目"
date: 2026-11-07
draft: false
tags: ["React", "Node.js", "MongoDB"]
categories: ["项目展示"]
description: "使用 MERN 栈构建的个人博客平台，支持文章管理、评论系统和用户认证"
---

# 💻 项目展示：React 个人博客平台

## 📋 项目概述

这是一个完整的个人博客管理系统，采用 **MERN Stack**（MongoDB, Express, React, Node.js）技术栈构建。

## 🎯 项目目标

- 为博主提供简洁易用的文章发布和管理功能
- 支持评论互动系统
- 完善的用户认证和权限管理
- 响应式设计，适配各种设备

## 🛠️ 技术栈

### 前端
- **React 18** + TypeScript
- **Redux Toolkit** 状态管理
- **Tailwind CSS** 样式设计
- **React Router v6** 路由管理
- **Axios** HTTP 请求处理

### 后端
- **Node.js** + **Express**
- **MongoDB** + **Mongoose**
- **JWT** 身份认证
- **bcryptjs** 密码加密

### DevOps
- **Docker** 容器化部署
- **GitHub Actions** CI/CD
- **PM2** 进程管理

## ✨ 核心功能

### 1. 文章管理
- ✅ 富文本编辑器支持
- ✅ Markdown 格式支持
- ✅ 图片上传和管理
- ✅ 草稿箱功能
- ✅ SEO 优化配置

### 2. 用户系统
- ✅ 注册/登录/登出
- ✅ JWT Token 认证
- ✅ 个人资料编辑
- ✅ 头像上传

### 3. 评论系统
- ✅ 多级评论回复
- ✅ 点赞功能
- ✅ 管理员审核机制
- ✅ 垃圾评论过滤

### 4. 后台管理
- ✅ 数据统计面板
- ✅ 用户管理
- ✅ 文章统计
- ✅ 评论审核

## 📦 项目结构

```bash
personal-blog/
├── frontend/              # React 前端
│   ├── src/
│   │   ├── components/    # 可复用组件
│   │   ├── pages/         # 页面组件
│   │   ├── store/         # Redux store
│   │   ├── hooks/         # 自定义 Hooks
│   │   └── utils/         # 工具函数
│   ├── public/
│   └── package.json
├── backend/               # Node.js 后端
│   ├── src/
│   │   ├── controllers/   # 控制器
│   │   ├── models/        # MongoDB 模型
│   │   ├── routes/        # API 路由
│   │   ├── middleware/    # 中间件
│   │   └── utils/         # 工具函数
│   ├── .env.example
│   └── package.json
└── docker-compose.yml     # Docker 编排文件
```

## 🚀 快速开始

### 前置要求
- Node.js >= 16
- MongoDB >= 5.0
- npm 或 yarn

### 安装步骤

1. 克隆仓库
```bash
git clone https://github.com/xiaowulai-s/personal-blog.git
cd personal-blog
```

2. 安装依赖
```bash
# 后端
cd backend && npm install

# 前端
cd ../frontend && npm install
```

3. 配置环境变量
```bash
# 复制环境变量模板
cp backend/.env.example backend/.env
```

4. 启动服务
```bash
# 启动后端
npm run dev --prefix backend

# 启动前端
npm run dev --prefix frontend
```

访问 http://localhost:3000 即可看到应用

## 📸 项目截图

*此处将展示项目的主要界面截图*

## 🔧 主要挑战与解决方案

### 挑战 1: 实时评论推送
- **问题**: 如何高效实现评论实时更新
- **方案**: 使用 Socket.io 实现 WebSocket 连接
- **效果**: 延迟 < 100ms

### 挑战 2: 图片上传性能
- **问题**: 大图片导致加载缓慢
- **方案**: 
  - 前端压缩
  - CDN 加速
  - 懒加载
- **效果**: 首屏图片加载时间减少 60%

## 📊 项目成果

- ⭐ GitHub Stars: 50+
- 👥 活跃贡献者：5 人
- 📈 日均访问量：100+ (独立博客)
- 🏆 获得技术分享多次引用

## 🔗 相关链接

- [在线演示](https://personal-blog-demo.vercel.app)
- [源码仓库](https://github.com/xiaowulai-s/personal-blog)
- [文档说明](./docs/README.md)

## 💡 未来规划

- [ ] 支持多语言国际化
- [ ] 增加暗黑模式
- [ ] 实现文章数据分析
- [ ] 集成第三方社交媒体分享

---

<div style="text-align: center;">
<strong>如果你喜欢这个项目，欢迎 Star 和 Fork！</strong> ⭐
</div>
