import type { APIRoute } from 'astro';
import { getPublishedPosts } from '../utils/posts';

const xml = (value: string) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const posts = await getPublishedPosts();
  const items = posts.map(({ id, data }) => {
    const url = xml(new URL('/posts/' + id + '/', site).href);
    return '<item><title>' + xml(data.title) + '</title><link>' + url + '</link><guid>' + url +
      '</guid><description>' + xml(data.summary) + '</description><pubDate>' +
      data.date.toUTCString() + '</pubDate></item>';
  });
  const feed = '<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel>' +
    '<title>坤舆格物轩</title><link>' + site + '</link><language>zh-CN</language>' +
    '<description>GeoSyntax 的网络、Cloudflare 和 AI 工程随笔</description>' + items.join('') + '</channel></rss>';
  return new Response(feed, { headers: { 'Content-Type': 'application/rss+xml;charset=utf-8' } });
};
