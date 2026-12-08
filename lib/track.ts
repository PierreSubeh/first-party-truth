// Usage measurement. Sends a cookieless custom event to Vercel Web Analytics
// after the response is sent, so a failure here can never slow down or break
// the tool itself. No IP address, URL a visitor checked, or other personal data
// is recorded: only the event name, the tool, and whether the caller looked
// like a browser or an automated client.
import { after } from 'next/server';
import { track } from '@vercel/analytics/server';

type Props = Record<string, string | number | boolean | null>;

const AUTOMATED = /bot|crawl|spider|slurp|curl|wget|python|httpx|axios|node-fetch|undici|go-http|java\/|okhttp|libwww|headless/i;

export function clientKind(req: Request): 'browser' | 'automated' {
  const ua = req.headers.get('user-agent') ?? '';
  return !ua || AUTOMATED.test(ua) ? 'automated' : 'browser';
}

export function trackUse(event: string, req: Request, props: Props = {}): void {
  const headers = req.headers;
  const data: Props = { ...props, client: clientKind(req) };
  try {
    after(async () => {
      try {
        await track(event, data, { headers });
      } catch {
        // Measurement must never affect the response.
      }
    });
  } catch {
    // after() is unavailable outside a request scope (for example in tests).
  }
}
