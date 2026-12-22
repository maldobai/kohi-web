const SHORT_HOSTS = new Set(['youtu.be', 'www.youtu.be']);
const VIDEO_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'music.youtube.com',
  'm.youtube.com',
]);

function videoId(url: URL) {
  const [route, id] = url.pathname.split('/').filter(Boolean);
  if (SHORT_HOSTS.has(url.hostname)) return route;
  if (route === 'watch') return url.searchParams.get('v');
  if (['embed', 'live', 'shorts'].includes(route)) return id;
  return null;
}

// Rebuild a canonical link so share tokens and unrelated parameters stay out of storage.
export function youtubeUrl(raw: string): string | null {
  const input = raw.trim();
  let url: URL;
  try {
    url = new URL(input.includes('://') ? input : 'https://' + input);
  } catch {
    return null;
  }

  if (!['https:', 'http:'].includes(url.protocol)) return null;
  if (url.username || url.password || url.port) return null;
  if (!SHORT_HOSTS.has(url.hostname) && !VIDEO_HOSTS.has(url.hostname)) return null;

  const video = videoId(url);
  const playlist = url.searchParams.get('list');
  if (!video && !playlist) return null;
  if (video && !/^[\w-]{11}$/.test(video)) return null;
  if (playlist && !/^[\w-]{2,128}$/.test(playlist)) return null;

  const output = new URL(
    video ? 'https://www.youtube.com/watch' : 'https://www.youtube.com/playlist',
  );
  if (video) output.searchParams.set('v', video);
  if (playlist) output.searchParams.set('list', playlist);

  const offset = url.searchParams.get('t') || url.searchParams.get('start');
  if (offset && /^[0-9hms]{1,12}$/.test(offset)) output.searchParams.set('t', offset);
  const index = url.searchParams.get('index');
  if (playlist && index && /^[1-9]\d{0,4}$/.test(index)) output.searchParams.set('index', index);
  return output.href;
}
