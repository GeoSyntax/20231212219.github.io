# 海风站的设计笔记

GeoSyntax 从地理信息走到 AI 网关，写过一篇排查推理请求在哪里排队的文章。把文章连成一条能走的线路，正好能让「地图」和「路径」这两个习惯出现在博客里。

## 看过的设计，保留下来的想法

| 参考 | 在坤舆格物轩的做法 |
| --- | --- |
| [Billy Xue 的个人站](https://yihengxue.com/) | 从用户给的场景导航出发。红色列车、灯塔、等车的旅客各有去处，给橘猫留一个没有文字招牌的彩蛋。 |
| [One Page Love 收录的 Sam Day](https://onepagelove.com/samday) | 把列车与作品的关系带进阅读。站点可以任意选择，车票承载标题、摘要和阅读时间。 |
| [Codrops 的 San Rita 地形网站案例](https://tympanus.net/codrops/2026/03/24/digital-craft-wild-soul-building-san-ritas-topographic-web-experience/) | 把地图做成可操作的目录。每座建筑对应一篇随笔，文章页和集章册再用同一处风景，帮助认路。 |
| [One Page Love 收录的 Daru Sim](https://onepagelove.com/darusim) | 切换昼夜会改变窗外的光、车灯、海面和山岛，夜间有单独绘制的场景。 |
| [One Page Love 收录的 Damián Panes](https://onepagelove.com/damian-panes) | 票号、站牌、像素图标和招贴标题沿用同一套视觉语言。正文使用适合长时间阅读的中文宋体。 |
| [CSS Design Awards 收录的 Bruno Simon](https://www.cssdesignawards.com/sites/brunos-portfolio/48599) 和 [他的可探索网站](https://bruno-simon.com/) | 给愿意多逛一会儿的人藏一些细节。摸猫会收到荐读，翻明信片能找回旧头像，集齐七枚站章会收到一张特别的通票。 |
| [Codrops 的 Yichen Xie 交互设计复盘](https://tympanus.net/codrops/2026/10/06/yichen-xie-portfolio/) | 保留常规导航和直接入口。赶时间的读者可以用搜索、时刻表和标签，随时跳到正文。 |

## 两种读法

**随便逛逛。** 打开站台电台，切到夜景。点列车，挑一个站名，看看开往那里的车票写了什么。读完文章后收票。下一次路过，地图上会多一个小勾，车票夹里会亮起一枚彩色邮票。

**带着问题来。** 按 `Ctrl / ⌘ + K`，输入「网关」或「SQLite」。进入文章后可以沿着目录定位小节，也能把文章链接直接发给朋友。浏览器关闭脚本时，随笔页仍能展示按日期排列的文章链接。

## 给下一位维护者

站点插画为本次使用内置图像生成工具制作的原创场景。首页题字、列车、站牌、饮料罐、站长图标和票面由 SVG、CSS 或 Canvas 绘制。参考网站只用于研究交互。正文和导航是实际网页文本。

地图的几何路径放在 `src/components/RouteMap.astro`，站名与邮票取景坐标放在 `src/utils/rail.ts`。更换地图时，同时核对站牌、列车停靠点和邮票取景。图中地名和线路均为虚构。
