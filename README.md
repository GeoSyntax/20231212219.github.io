# 坤舆格物轩 · blog.ghy.ccwu.cc

GeoSyntax 的东方水墨个人博客「坤舆格物轩」，基于 Astro 构建并部署至 GitHub Pages（自定义域名 `https://blog.ghy.ccwu.cc`）。

## 本地预览与构建

```bash
npm install
npm run dev      # 本地开发预览
npm run build    # 生成静态站点至 dist/
npm run preview  # 预览生产构建产物
```

## 新增随笔

在 `src/content/posts/` 目录下新建 `.md` 文件，填写如下 Frontmatter 即可自动收录到首页、随笔归档与标签筛选中：

```markdown
---
title: "文章标题"
date: 2026-04-15
tags: ["AI 网关", "随笔"]
summary: "一两句简短摘要，展示在首页与归档卡片上。"
---

正文内容……
```

推送至 `main` 分支后，GitHub Actions（`.github/workflows/deploy.yml`）会自动构建并发布到 GitHub Pages。
