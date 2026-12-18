---
title: "橙色云朵亮了，为什么首页还是 DYNAMIC？"
date: 2026-12-18
tags: ["网络手记", "Cloudflare", "CDN", "缓存"]
summary: "拿首页、站台海报和一段样式表做对照。分清 MISS、DYNAMIC、BYPASS，再追一次看似命中、却仍然要等源站的请求。"
---

打开一个静态博客，按下 F12。海景图旁边写着 `HIT`，样式表也是 `HIT`，偏偏最先请求的首页写着 `DYNAMIC`。

站长大概会有点不服气。我的首页明明是 Astro 在构建时生成的一个 HTML 文件，服务器上连数据库都没有，哪里动态了？

这个词翻译成「动态网页」，很容易把人带进沟里。Cloudflare 在这里说的是**这次请求有没有资格去查边缘缓存**。至于 HTML 是昨晚生成的，还是刚刚从数据库拼出来的，它未必知道。

## 先给三个请求排排座

假设一个博客的首页、海报和样式表都经过 Cloudflare，沿用默认的缓存资格设置，资源能够公开访问。把下面三个路径写在纸上，猜一猜第二次请求可能是什么状态。

```text
/
/rail/coast-day.webp
/_astro/entry.8fe21a.css
```

后两个文件的扩展名在 [Cloudflare 默认缓存类型](https://developers.cloudflare.com/cache/concepts/default-cache-behavior/#default-cached-file-extensions)里。首页即使最终由磁盘上的 `index.html` 提供，默认也不会因此获得 HTML 缓存资格。同样的道理，一个公开的 JSON 文件也不能只靠「内容很少变化」得到缓存。

所以，三条请求同时出现 `DYNAMIC`、`HIT`、`HIT`，完全说得通。以上是排查用的示例，实际站点还要看 Cache Rules、Workers 和源站响应。

## 最值得记的区别是有没有查过

我把[常见缓存状态](https://developers.cloudflare.com/cache/concepts/cache-responses/)记成几句可以接着问下去的话。

| 响应头 | 这次发生了什么 | 接下来查什么 |
| --- | --- | --- |
| `DYNAMIC` | 请求没有进入常规缓存查找 | 主机名、路径、扩展名和规则是否匹配 |
| `MISS` | 有资格缓存，这次没找到可用副本 | 下一次相同请求能否命中 |
| `HIT` | 这次由缓存提供内容 | 版本对不对，耗时落在哪一段 |
| `BYPASS` | 原本具备资格，最终绕过缓存 | 源站响应指令、Cookie 和规则覆盖 |
| `REVALIDATED` | 缓存向源站确认旧副本仍有效 | 为什么需要这么频繁地确认 |

`MISS` 和 `DYNAMIC` 在源站日志里都可能表现为「有人来取文件了」。修法却差得很远。给一个始终没有资格进缓存的页面连刷十次，通常只会给源站多送十份工作。

## 别把每次刷新都变成一次新实验

为了拿到新内容，给资源地址加个随机数是个常见招数。换到排查命中率时，这个习惯恰好会捣乱。

```text
/rail/coast-day.webp?v=41
/rail/coast-day.webp?v=42
```

[默认缓存键](https://developers.cloudflare.com/cache/how-to/cache-keys/)把查询字符串算在里面。源站可以把这两个地址映射到同一份文件，缓存却可能分别给它们留两个位置。每次刷新都换时间戳，当然很难碰见刚才那个副本。

我会把 URL 固定住，在 PowerShell 里对自己站点的一张公开小图做三次普通 GET。

```powershell
$url = 'https://blog.example.com/avatar.svg'
1..3 | ForEach-Object {
  curl.exe -sS --max-time 15 -o NUL -D - $url |
    Select-String '^(HTTP/|cf-cache-status:|age:|cf-ray:|cache-control:|etag:)'
  Start-Sleep -Seconds 2
}
```

假设第一次的结果是 `MISS`，随后两次是 `HIT`，且机房后缀相同，`Age` 从 2 增到 4。这和一个刚被填入的副本很相符。`Age` 记的是副本已经待了多久。要判断剩余寿命，还得看有效期。对象重新验证、被清理或换了缓存位置，读数都可能改变。

如果连续出现 `MISS`，我会先确认路径、参数和落点没有变化，再看响应状态、缓存指令与是否设置了 Cookie。浏览器 Network 面板如果写着 `from memory cache`，这一次甚至可能没有请求边缘节点，别把它和刚跑的 curl 混在一起。

## 还有一种「省了流量，没省时间」

设想源站给海报附了一枚 `ETag`。副本需要重新验证时，缓存可以带着这枚版本标识回去问一句，文件变了吗？

源站说「没变」，回一个 `304`，整张图就不用重传。但这一问一答仍要跨过边缘到源站的距离。客户端最后有可能拿着完整图片、看到 `200` 和 `REVALIDATED`，同时在瀑布图里看见一截不短的等待。

这也是我看到 `Cache-Control: no-cache` 时会多停一眼的原因。按 [HTTP 缓存语义](https://www.rfc-editor.org/rfc/rfc9111.html#section-5.2.2.4)，副本可以存，复用之前需要成功验证。Cloudflare 实际如何处理还与 [Origin Cache Control](https://developers.cloudflare.com/cache/concepts/cache-control/) 配置有关。`no-store` 才明确要求不要存储这份响应。

## 有些低命中率值得保留

假如文章页为登录用户多显示一个草稿入口，或者同一个地址会返回读者各自的订阅信息，我宁愿让它每次都去问源站。追求漂亮的全站命中率，最怕把甲读者的页面交到了乙读者手上。

所以我真正会看的，是那几张重复下载代价很大的公共图片有没有命中，首页的第一口数据要等多久，以及文章改完以后，读者何时能拿到新版本。

最后一个问题往往最磨人。[下一站拿一次静态博客发布来拆](/posts/network-04-static-release/)，看看为什么清完边缘缓存，手机里还住着昨天的页面。
