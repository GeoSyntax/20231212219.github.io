// A station is identified by the post slug, even when a new article changes its position.
const names: Record<string, string> = {
  'network-01-dns-anycast': '解析台',
  'network-02-curl-timing': '测速坡',
  'network-03-cf-cache-status': '缓存港',
  'network-04-static-release': '发布台',
  'network-05-http3-quic': '快线站',
  'network-06-lcp-fonts': '首屏塔',
  'gpt-relay-inspector-forensics': '探针港',
  'ai-client-boundary-security': '边界台',
  'team-subscription-grey-market': '算力湾',
  'model-proxy-entropy-probe': '验真灯塔',
  'gateway-queue-timeout': '调度台',
  'coop-desktop-ui-tree': '控件站',
  'sqlite-hybrid-rag-kb': '藏书阁',
};

export function stationName(id: string, tag?: string) {
  return names[id] ?? (tag ? Array.from(tag).slice(0, 4).join('') + '站' : '新站');
}

// Region inside the 1536 × 1024 atlas for each of the seven souvenir stamps.
export const scenes = [[55,72],[421,13],[812,45],[1160,41],[1030,458],[620,473],[110,467]] as const;

// Tie the artwork to the issue number so publishing a new post won't move older souvenirs.
export function sceneFor(issue: number) {
  return (scenes.length - (issue % scenes.length)) % scenes.length;
}

const stampKey = 'kunyu-rail-stamps-v1';
const memory = new Set<string>();

export function stamps() {
  try {
    const ids: unknown = JSON.parse(localStorage.getItem(stampKey) || '[]');
    if (Array.isArray(ids)) return new Set<string>(ids.filter(id => typeof id === 'string').concat([...memory]));
  } catch { /* Storage may be disabled. */ }
  return new Set(memory);
}

export function markRead(id: string) {
  memory.add(id);
  try { localStorage.setItem(stampKey, JSON.stringify([...stamps()])); } catch {}
  syncStamps();
}

export function syncStamps() {
  const saved = stamps();
  document.querySelectorAll<HTMLElement>('[data-stamp]').forEach(el => {
    el.classList.toggle('is-stamped', saved.has(el.dataset.stamp!));
  });
  document.querySelectorAll<HTMLElement>('[data-tally]').forEach(el => {
    const ids = JSON.parse(el.dataset.tally!) as string[];
    el.textContent = String(ids.filter(slug => saved.has(slug)).length);
  });
}
