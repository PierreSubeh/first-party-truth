import { SITE_URL } from './site';

const INDEXNOW_KEY = 'a5358767c05d491abdcd100c693bfaf7';

// Fire-and-forget IndexNow ping. Never throws; failures are logged and swallowed.
export function pingIndexNow(urls: string[]): void {
  if (!urls.length) return;
  try {
    void fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host: new URL(SITE_URL).host,
        key: INDEXNOW_KEY,
        keyLocation: `${SITE_URL}/${INDEXNOW_KEY}.txt`,
        urlList: urls,
      }),
    }).catch(() => {});
  } catch {
    // Never let an indexing ping break a request.
  }
}
