async page => {
  // Run this with playwright-cli against a production preview on localhost:4321.
  const base = 'http://127.0.0.1:4321';
  const session = await page.context().newCDPSession(page);
  const samples = [];
  let baseline = false;
  const intercept = async route => {
    const response = await route.fetch();
    const css = await response.text();
    const fallbacks = css.replace(/["']?Kunyu (Sans|Serif|Signs|Coast)["']?\s*,\s*/g, '');
    await route.fulfill({ response, body: baseline ? fallbacks : css });
  };
  await session.send('Network.enable');
  await session.send('Network.setCacheDisabled', { cacheDisabled: true });
  await page.route('**/*.css', intercept);
  try {
    for (const [width, height] of [[390,844],[1440,900]]) {
      await page.setViewportSize({width, height});
      for (let round = 1; round <= 3; round++) {
        for (const group of ['fontsource','station']) {
          baseline = group === 'fontsource';
          await page.goto(base + '/?theme=light', { waitUntil:'load' });
          const metrics = await page.evaluate(async () => {
            await document.fonts.ready;
            const resources = performance.getEntriesByType('resource');
            const files = resources.filter(r => new URL(r.name).pathname.endsWith('.woff2'));
            const image = resources.find(r => r.name.includes('/rail/coast-day'));
            return {
              fonts: files.length,
              encodedBodyBytes: files.reduce((sum,f) => sum + f.encodedBodySize, 0),
              fontBytes: files.map(f => f.encodedBodySize).sort((a,b) => b-a),
              customFonts: files.filter(f => f.name.includes('kunyu-')).length,
              imageBytes: image?.encodedBodySize,
            };
          });
          if (!metrics.imageBytes || metrics.fontBytes.includes(0) ||
              baseline !== (metrics.customFonts === 0)) throw Error('Incomplete sample');
          samples.push({ width, height, round, group, ...metrics });
        }
      }
    }
  } finally {
    await page.unroute('**/*.css',intercept);
    await session.send('Network.setCacheDisabled', {cacheDisabled: false});
    await session.detach();
  }
  return {browser:'Chrome', theme:'light', browserCache:false, source:'local production preview', samples};
}
