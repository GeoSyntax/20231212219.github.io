# 坤舆格物轩 · GeoSyntax 的海岸线

GeoSyntax 的个人博客。海风站的红色电车通往随笔地图，灯塔通往小玩意贩卖机，长椅上的旅客有一张可以翻面的明信片。摸摸橘猫，它会优先推荐一篇还没盖章的随笔。

站点由 Astro 静态生成，正文保存在 Markdown 文件里。设计取材与交互思路见 [设计笔记](DESIGN.md)。

## 运行

使用 Node.js 22 和 npm。首次安装后可直接开发。

```sh
npm ci
npm run dev
```

检查并预览生产构建。

```sh
npm run check
npm run build
npm run preview
```

## 读者入口

| 地址 | 可以做什么 |
| --- | --- |
| `/` | 点场景去往各页，切换昼夜，打开取景模式或收听站台电台 |
| `/posts/` | 点击站牌或在地图内按左右键换站，点击对应车票读文章 |
| `/posts/?view=list` | 查看按日期排序的时刻表，按标签筛选 |
| `/posts/?view=stamps` | 翻看集章册、保存纪念票、打开橘子站长的来信 |
| `/toys/` | 选一罐小工具，或打开格物台了解推理请求的五个环节 |
| `/about/` | 翻看明信片，了解站名及联系方式 |
| `/rss.xml` | 订阅已发布的随笔 |

全站可按 `Ctrl / ⌘ + K` 搜索。阅读无需解锁任何站点。文末盖章后可以把当站的纪念票存成 PNG。收集七枚不同的站章，可在橘子来信里拿到 KY000 环岛通票。

主题和已读记录保存在当前浏览器的 localStorage 中，清除站点数据后会重置。URL 可临时指定 `?theme=dark` 或 `?theme=light`。音乐由浏览器的 Web Audio API 合成，需手动播放，离开站台时停止。

## 网络专线

在 `/posts/?tag=网络手记` 查看全六篇。随笔地图可以在网络专线和往期随笔之间换乘。文章按文件名前缀 `network-01` 到 `network-06` 排列，依次讲 DNS 与 Anycast、首字节耗时、Cloudflare 缓存、静态站发布、HTTP/3 和首屏字体。

第二篇的 [分段计时器](src/components/TimingBench.astro) 在读者浏览器中模拟请求，不向外部发送数据。第六篇提供本地构建的 [十二次对照记录](public/measurements/coast-fonts.json)。需要复测时，先在 4321 端口运行生产预览，再用已打开 Chrome 的 Playwright CLI 执行 `playwright-cli run-code --filename scripts/measure-fonts.js`。字库、首屏文案和浏览器版本变化后，未来结果可能不同。

公开署名统一使用 GeoSyntax。对外联络通过 GitHub，订阅通过 RSS。发布前同时检查正文、图片说明、分享元数据与下载文件。

## 写随笔

在 `src/content/posts/` 新建一个以短横线分隔的英文文件名，例如 `first-token.md`。文件名会成为链接与收藏记录的标识。

```markdown
---
title: 第一个字为什么来得这么慢
date: 2026-12-01
tags: [AI 网关, 推理调度]
summary: 记一次从请求日志追到推理队列的排查。
draft: false
---

## 先把时间线画出来

这里开始写正文。
```

- `draft: true` 可隐藏草稿。可选的 `cover` 指向自备封面，如 `/assets/example.webp`。
- 新文章自动进入地图、时刻表、搜索、集章册和 RSS。按日期倒序排列，同日按文件名升序排列。从最早的一篇起，每七篇生成一段线路。
- 站名默认取第一个标签的前四个字符加「站」。可在 `src/utils/rail.ts` 的 `names` 中为文章指定短站名。
- 修改发布日期可能改变票号与邮票图案。已读记录跟随文章文件名。

## 资源

- `public/rail/` 收录本站生成的海岸场景、地图、站台、车窗和手绘 SVG。首页为宽屏、近方形和竖屏分别准备了日夜场景。
- `src/components/PlatformRadio.astro` 中的《海风慢车》《灯塔来信》使用音符序列和浪声合成。
- `src/fonts/` 中的 Kunyu Signs、Kunyu Sans、Kunyu Serif 是为当前内容裁剪的本地字库，分别源自 [缝合像素字体](https://github.com/TakWolf/fusion-pixel-font)、[Noto Sans SC](https://fonts.google.com/noto/specimen/Noto+Sans+SC) 和 [Noto Serif SC](https://fonts.google.com/noto/specimen/Noto+Serif+SC)。Kunyu Coast 只保留站台首屏所需的常用字符，也源自 Noto Sans SC。许可文件在 `public/fonts/`。新增文字由本地 Fontsource 字体自动补齐，不需要先运行字体脚本。
- 批量更新内容后如需重做瘦身字库，可在 `npm ci` 后运行 `uv run scripts/subset_fonts.py "NotoSansSC[wght].ttf" "NotoSerifSC[wght].ttf"`，传入从 Google Fonts 下载的两份可变字体文件路径。

## 部署

`.github/workflows/deploy.yml` 在推送到 `main` 或手动触发后构建并发布 `dist/`。自定义域名取自 `public/CNAME`。更换域名时同步更新 `astro.config.mjs` 中的 `site`，确保规范链接、RSS 及纪念票上的站址一致。
