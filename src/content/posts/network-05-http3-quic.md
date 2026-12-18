---
title: "还没连上网站，HTTP/3 测试就失败了"
date: 2026-12-18
tags: ["网络手记", "Cloudflare", "HTTP/3", "QUIC"]
summary: "一次真实的 curl 报错，牵出三个很容易混在一起的问题。工具会不会说 HTTP/3，连接最终用了什么协议，以及它到底帮哪一部分请求省了时间。"
---

为了写这篇文章，我准备拿 curl 对比一下 HTTP/2 和 HTTP/3。第一条有用的结果来得特别快，连网站地址都没填。

```text
curl: option --http3-only: the installed libcurl version does not support this
```

这是一次很划算的失败。要是我先打开 Cloudflare 控制台，对着 HTTP/3 开关来回点上半天，最后得到的也还是这行字。

## 先问问手上的工具

在这次测试用的 Windows 环境里，`curl.exe -V` 报的是 8.9.1。版本号看起来够新，但往下翻到 `Features`，没有 `HTTP3`，连 `HTTP2` 也没有。

同一个 curl 版本，可以搭配不同的构建选项和协议库。[curl 对 HTTP/3 的说明](https://everything.curl.dev/http/versions/http3.html)里专门讲了这个前提。碰到上面的报错，工具在本机就已经拒绝了参数，远处的机房还没机会发表意见。

我会先跑这两行，第二行还能看到终端实际找到了哪一个可执行文件。

```powershell
curl.exe -V
Get-Command curl.exe -All | Select-Object -ExpandProperty Source
```

不想换工具也可以先用浏览器。在 Chrome 开发者工具的 Network 面板里，右击表头，勾选 Protocol。重新访问自己的站点，分别看文档、CSS 和大图那几行。看到 `h3`，就能确认那条网络请求实际用到了 HTTP/3。

## 第一行是 h2，下一行是 h3

这两个结果完全可以同时成立。

浏览器第一次接触一个站点时，可能先建起 HTTP/2 连接，从响应里的 [Alt-Svc](https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Alt-Svc) 得知，同一服务还可以通过 HTTP/3 访问。后续请求才有机会走另一条连接。有些客户端也能通过其他途径提前得知可用协议，所以首次访问也有可能直接使用 h3。

```http
Alt-Svc: h3=":443"; ma=86400
```

这行示例是在告诉客户端，443 端口还提供一个可选服务。`ma` 给这条服务信息设置了有效期。它没有承诺下一次请求一定能连通，更不会把图片的缓存时间顺带改成一天。

再把路径往后画一段。Cloudflare 的 [HTTP/3 开关](https://developers.cloudflare.com/speed/optimization/protocol/http3/)控制访客到边缘的连接。你在浏览器里看见 `h3`，仍然不能据此推断边缘到源站使用了什么协议。要是图片直接 `HIT`，这一次甚至不必为了取图再跑到源站。

## 丢了一个包，另一张图要不要等

拿站台的三个资源想象一下。样式表、字体、海景图同时从同一条 HTTP/2 连接上回来。

HTTP/2 能把不同请求的数据交错发送，底下的 TCP 仍然按顺序向上层交付字节。假设海景图的一段数据在途中丢了，后面有些已经抵达的字节也要等中间的缺口补上。碰巧其中装着字体，标题就可能一起等。

[HTTP/3](https://www.rfc-editor.org/rfc/rfc9114.html#section-2) 把这些请求交给 QUIC 的不同流。某个流缺少了几段数据，其他已经完整抵达、又没有额外依赖的流可以继续交付。这里省下的是被别的流牵连的那段等待。

当然，[QUIC 也有拥塞控制](https://www.rfc-editor.org/rfc/rfc9000.html#section-13)。几条流还在共用链路，丢包仍可能影响整个连接的发送速度。如果实验里只有一个大文件顺序下载，恰好很难观察到刚才这个优势。

## 三条命令，问三个问题

下面这组实验需要一份同时支持 HTTP/2 和 HTTP/3 的 curl。请用自己的 HTTPS 公开文件替换示例地址。我在这台缺少协议支持的机器上没有得到两组可比较的网速数据。

```powershell
$url = 'https://blog.example.com/rail/coast-day.webp'
$fmt = 'status=%{response_code} protocol=%{http_version} first=%{time_starttransfer} total=%{time_total} bytes=%{size_download}\n'

curl.exe --http2 -sS --max-time 15 -o NUL -w $fmt $url
curl.exe --http3-only -sS --max-time 15 -o NUL -w $fmt $url
curl.exe --http3 -sS --max-time 15 -o NUL -w $fmt $url
```

- 第一条尝试协商 HTTP/2。记得看输出里的实际版本，协商结果可能是 HTTP/1.1。
- 第二条只允许 HTTP/3。QUIC 这条路走不通，它就会失败。
- 第三条允许[回退到其他协议](https://curl.se/docs/manpage.html#--http3)。命令成功了，最后显示 `protocol=2`，只能给 HTTP/2 记一笔成功。

如果第二条反复失败，第三条却稳定回到 h2，我会确认服务端确实启用了 HTTP/3，再用同一设备换一条网络复查。QUIC 基于 UDP，能建立 TCP 443 连接，只证明 TCP 那条路通了。一次失败不足以认定某个运营商拦了 UDP。

## 比较时我会把一张表拆成两张

第一张记录**能不能连通**。每次尝试的协议、实际协议、退出码、是否回退，都留下来。把失败项删掉，最难受的那部分等待也会一起消失。

第二张才比**连上以后有多快**。挑同一份文件、相同缓存状态和接近的网络条件，交替测试两种协议。两边都测完，再回到真实页面，看多个请求一起跑时，最先能读正文的时间有没有变。

最有意思的结果，可能是海报下载用时几乎没变，标题却更早出现了。对于一个写文章的小站，我更愿意把这笔收益记在后者身上。

[下一站](/posts/network-06-lcp-fonts/)就不比协议了。直接打开这座站台的网络面板，看一行中文究竟要下载多少字体。
