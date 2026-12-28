import { createStore } from './storage.js';
import { el } from './dom.js';

const BING = 'https://www.bing.com';
const MAX_AGE = 60 * 60 * 1000; // Ask Bing for a new image at most once an hour.

async function fetchWallpaper() {
  const response = await fetch(`${BING}/HPImageArchive.aspx?format=js&idx=0&n=1&mkt=en-US`, {
    credentials: 'omit',
    signal: AbortSignal.timeout(10_000),
  });
  if (!response.ok) throw new Error(`Wallpaper request failed: ${response.status}`);
  const { images: [image] } = await response.json();
  return {
    fetchedAt: Date.now(),
    base: BING + image.urlbase,
    credit: image.copyright,
    link: image.copyrightlink,
  };
}

export async function showBackground() {
  const store = createStore('background');
  let shown;

  async function show(wallpaper) {
    if (wallpaper.base === shown?.base) return;
    const large = window.innerWidth * window.devicePixelRatio > 1920;
    const image = el('img', { className: 'background', alt: '', crossOrigin: 'anonymous' });
    image.src = `${wallpaper.base}_${large ? 'UHD' : '1920x1080'}.jpg`;
    await image.decode(); // Swap only once it is ready, so the page never flashes.

    const credit = el('a', { className: 'background-credit', textContent: wallpaper.credit });
    if (wallpaper.link?.startsWith('https://')) credit.href = wallpaper.link;
    document.querySelectorAll('.background, .background-credit').forEach((node) => node.remove());
    document.body.prepend(image);
    document.body.append(credit);
    shown = wallpaper;
  }

  // Without a network the last image stays, or the plain page color if there is none.
  try {
    const cached = await store.get();
    if (cached) await show(cached).catch(console.warn);
    if (cached && Date.now() - cached.fetchedAt < MAX_AGE) return;
    const fresh = await fetchWallpaper();
    await store.set(fresh);
    await show(fresh);
  } catch (error) {
    console.warn(error);
  }
}
