---
title: "清了 Cloudflare 缓存，为什么手机上还是昨天的首页？"
date: 2026-12-18
tags: ["网络手记", "Cloudflare", "GitHub Pages", "静态站"]
summary: "一次发布可能同时留下旧 HTML、新 CSS 和两张同名海报。按文件名能否代表内容分配缓存时间，给 Astro 静态站留一条可回退的更新路径。"
---

这座站台有两种容易认错的「换画」。

换掉首页那句问候，改的是 HTML。把晴天海报画得更亮一点，改的是 `/rail/coast-day.webp`。部署时它们可以坐同一趟车出去，抵达读者手机的时间却可能相差几小时。

要是首页已经说着新台词，背后还挂着旧画，这趟发布究竟算成功了没有？

## 先找出哪个地址还在指向过去

在浏览器里打开开发者工具，切到 Network，先照常刷新一次。别急着勾 Disable cache。这一趟要看的，恰恰是浏览器自己留了什么。

我会先点文档请求，直接看 Response 里的 HTML，然后找它引用的样式表。样式表里还能找到海报地址。把三者排成一行，问题就好定位了。

```text
/index.html   →   /_astro/index.A1B2C3.css   →   /rail/coast-day.webp
   文档                样式表                         海报
```

这里的散列值是示意。实际访问根目录时，地址栏往往只有 `/`。清理缓存也要认准读者真正请求的 URL。

如果 HTML 还在引用旧样式，先查文档。如果样式已经是新版，图片却来自 `disk cache`，边缘节点可能压根没有等到这次取图请求。此时再勾上 Disable cache 刷新，比较两次请求。这个开关针对本地浏览器缓存，Cloudflare 那一层仍然在。

## 我给文件分三个抽屉

翻一下 Astro 构建后的 `dist`，会看到几类脾气很不一样的文件。[Astro 的 public 目录](https://docs.astro.build/en/basics/project-structure/#public)适合放需要保留原名的资源。方便的代价是，替换文件内容时，地址也可以纹丝不动。

| 文件 | 发布后会怎样 | 我会怎么处理 |
| --- | --- | --- |
| 带内容指纹的 CSS、JS 和字体 | 改内容通常就会换 URL | 确认文件名随内容变，再考虑长缓存 |
| 固定地址的海报、头像、图标 | 新旧内容可能共用 URL | 保守设置缓存时间，重要更新直接换文件名 |
| 首页、文章页和 RSS | 读者要从稳定入口看到新内容 | 优先保证能更新，按需重新验证 |

最省心的一次海报更新，是让新旧海报都存在一阵子。先放入 `coast-day-v2.webp`，让新样式引用它，旧版海报继续保留。旧读者的样式表还没过期，至少也能看到一张完整的图。

如果发布系统每次都拿全新的构建目录替换旧目录，要特别留意旧 HTML 仍然引用的带指纹文件。指纹可以让新旧资源分家，却不能保证旧地址一直有人照看。

## 给 Cloudflare 一条边界很窄的规则

拿只托管公开静态文件的 Astro 博客举例。我会先在 Cloudflare 的 **Caching → Cache Rules** 里建一条只匹配构建资源的规则。下面的主机名要换成自己的。

```text
(http.host eq "blog.example.com" and
 starts_with(http.request.uri.path, "/_astro/"))
```

[这个表达式](https://developers.cloudflare.com/ruleset-engine/rules-language/functions/#starts_with)没有碰首页、文章、RSS 或私人接口。再去看 [Cache Rules 的设置](https://developers.cloudflare.com/cache/how-to/cache-rules/settings/)。

1. **Cache eligibility** 选 `Eligible for cache`，允许这一小组资源参与缓存。
2. **Edge TTL** 先选有源站缓存指令就尊重它、没有就使用默认行为的选项。先确认实际响应，再决定是否需要延长边缘有效期。
3. **Browser TTL** 先选 `Respect origin`。浏览器一旦把文件存下，后面能做的事情比想象中少。

这条保守规则有可能跟默认行为差不多。CSS 本来就可能命中。要是前后两组请求的状态、回源次数和更新体验都一样，我会删掉这条规则，少一个维护点。

真正需要调长缓存时，我只给已经确认「内容一变，地址就变」的成功响应做实验。固定路径上的错误页、登录态和按用户变化的接口，都不适合套用同一份策略。尤其别为了让首页出现一个 `HIT`，就把整站响应里的 `private` 和 `no-store` 一起忽略掉。

另一个很容易忘掉的细节是[规则顺序](https://developers.cloudflare.com/cache/how-to/cache-rules/order/)。多条匹配规则可以叠加。遇到相互冲突的设置，最后一条匹配的规则会生效。排查时我会把所有能命中这条 URL 的规则一起展开看。

## 两只时钟，各走各的

假设海报在浏览器里可以新鲜地待四小时。上午九点，读者打开过旧海报。十点我替换了文件，随后在 Cloudflare 按 URL 清除了这张图。

十点零一分，一个新访客来取图，边缘节点可以去拿新版。老读者的手机却可能判断手里的旧副本还能用到下午一点。两个读者坐在一起，各自都做了符合缓存规则的事。

这就是 [Edge TTL 和 Browser TTL](https://developers.cloudflare.com/cache/how-to/edge-browser-cache-ttl/) 最重要的区别。站长能主动清理边缘副本，没法靠同一个按钮撤回已经发到设备上的有效响应。

## 我会这样验收一次发布

先记下新版本独有的一句话、一个新资源地址。确认托管平台已部署成功，直接访问新资源，检查状态码和内容。随后检查首页、文章目录、RSS，看看它们是否都指向新版本。

只在确认边缘仍持有旧内容时，我才会[按 URL 清理对应文件](https://developers.cloudflare.com/cache/how-to/purge-cache/purge-by-single-file/)。用了自定义缓存键，还要核对参与区分副本的请求头和参数，普通的单 URL 清理可能覆盖不全。

最后找一台之前来过的手机，像普通读者那样点开书签。无痕窗口能证明新访客看到了什么。那台舍不得清缓存的旧手机，才最有可能把发布流程里藏着的漏洞告诉我。
