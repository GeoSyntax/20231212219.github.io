---
title: "带宽跑满，网页却迟迟不动。首字节的 600 毫秒去哪了？"
date: 2026-12-18
tags: ["网络手记", "Cloudflare", "curl", "TTFB"]
summary: "curl 报出的 DNS、连接、握手和首字节时间，直接相加会把同一段路算好几遍。拿一张时间单做减法，再设计一组能复测的对照。"
---

有一种慢，让人特别想重启路由器。

下载一个大文件，进度条跑得欢快。点开只有几十 KiB 的博客首页，浏览器标签转了好一阵，随后文字几乎同时跳出来。再点一次，又快得像刚才什么都没发生过。

如果这时只能留一张图，我会留下浏览器网络面板里那条 HTML 请求的 Timing。带宽测试很擅长告诉我，一旦开始搬东西，能搬多快。这次让我等得心烦的，偏偏是搬第一件东西之前的那段时间。

## 把秒表装在同一个起点

我用 Windows 时通常先跑下面几行。把占位域名换成自己的博客，选一个无需登录、直接返回 200 的 HTTPS 地址。首页会跳转的话，先找到最后那个地址。

```powershell
$url = 'https://blog.example.com/'
$fmt = 'code=%{response_code} http=%{http_version} dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ready=%{time_pretransfer} first=%{time_starttransfer} total=%{time_total}\n'
curl.exe -sS --max-time 15 --compressed -o NUL -w $fmt $url
```

在 macOS 或 Linux 下可以复用同一段格式串，把接收响应体的位置换成 `/dev/null`。

```bash
curl -sS --max-time 15 --compressed -o /dev/null \
  -w 'code=%{response_code} http=%{http_version} dns=%{time_namelookup} tcp=%{time_connect} tls=%{time_appconnect} ready=%{time_pretransfer} first=%{time_starttransfer} total=%{time_total}\n' \
  https://blog.example.com/
```

我刻意用了 GET。`-o NUL` 只是丢掉下载后的正文，数据仍然会走完网络。换成 `-I` 就发出了 HEAD 请求，站点和中间层可能会用不同方式处理它。

## 一道容易算错的减法题

下面是为说明算法编的一组数，单位是秒。假设这次走 HTTPS 和 HTTP/2，一次新连接，直接访问，没有显式代理、重定向和中间的 1xx 响应。

```text
code=200 http=2
dns=0.020 tcp=0.090 tls=0.180 ready=0.181
first=0.600 total=0.640
```

我第一次读这种输出时，最容易犯的错就是顺手把前几项都加起来。[curl 的计时字段](https://curl.se/docs/manpage.html#-w)大多共用一个起点。`tcp=0.090` 的意思是，走到连接建好这一步，表上已经过了 90 毫秒。

| 这一段在做什么 | 计算方式 | 耗时 |
| --- | --- | ---: |
| 解析完成 | 20 − 0 | 20 ms |
| 建立 TCP 连接 | 90 − 20 | 70 ms |
| TLS 握手 | 180 − 90 | 90 ms |
| 传输前的其余准备 | 181 − 180 | 1 ms |
| 准备就绪到收到首字节 | 600 − 181 | 419 ms |
| 收到首字节到本次传输结束 | 640 − 600 | 40 ms |

六段加在一起刚好 640 毫秒。就算把最后 40 毫秒全部省掉，前面那段等待依旧完整。为了这条 HTML 请求把宽带套餐再升一级，我多半会失望。想自己试试，可以拖动[文末的计时器](#timing-lab)，把其中一段压到零。

## 最长的 419 毫秒，谁来认领？

先别把它填到后端同学的工单里。

`first - ready` 从客户端即将开始传输算起。请求还得发出去，边缘节点还要处理它，必要时再去源站取内容，最先返回的字节还得走回来。单站在客户端这一头，看不见这些动作的分界。

我会找同一 URL 的两次记录。一次 `CF-Cache-Status` 是 `HIT`，另一次是 `MISS`。如果请求的网络、协议、机房后缀、响应版本都相近，而差距主要落在这一段，回源路径就值得查。即便如此，两次请求的时间差也只能当线索。要让源站认领其中的某一截，还得对它自己的日志。

如果两次都是 `HIT`，连接阶段却忽快忽慢，我就先把缓存设置放下。相同文件用 `-4` 单测一轮，再在具备 IPv6 连通性的环境用 `-6` 测一轮。有时候混在一起的两簇数字，分开以后各自都很稳定。

## 我会把失败的那几行也留下

下面这段会发出五次独立请求，间隔两秒。只输出排查所需的几个响应头，避免整份 Cookie 跟着日志到处跑。

```powershell
1..5 | ForEach-Object {
  curl.exe -sS --max-time 15 --compressed -D - -o NUL -w $fmt $url |
    Select-String '^(HTTP/|cf-ray:|cf-cache-status:|age:|code=)'
  "exit=$LASTEXITCODE"
  Start-Sleep -Seconds 2
}
```

这些进程没有复用上一条 curl 连接。系统 DNS 缓存和 CDN 缓存仍然可能是热的。五次里如果有一次超时，我会写下「四次成功，一次超时」，再给成功的四次算中位数。只贴最快的一行，很容易把最影响体验的那次藏起来。

还有两个坑。走 HTTPS 代理时，`time_connect` 可能记的是连到代理的时刻。切到 HTTP/3 后，连接过程也换成了 QUIC。上面那张 TCP、TLS 拆分表有明确的适用条件，换了条件就得换读法。

最后再回到浏览器。curl 已经拿到第一个字节，浏览器可能还没发现那张占满屏幕的海景图。[首字节时间](https://web.dev/articles/ttfb)帮我决定从哪一段开始查。读者真正等到的，是字能读、图能看、链接能点的那一刻。

要是日志里每次都出现 `DYNAMIC`，可以接着去[缓存港](/posts/network-03-cf-cache-status/)看看，这个词到底在说什么。
