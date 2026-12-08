// Shared domain scan logic. Used by the /api/scan route and the MCP scan_domain,
// get_offers and get_corrections tools. Every outbound request goes through
// safeFetch, which refuses private, loopback, link local and metadata
// addresses on every hop, including redirects.
import { SITE_URL } from './site';
import { safeFetch, assertPublicHost, BlockedTargetError } from './safe-fetch';

export const DOMAIN_PATTERN = /^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/i;
const UA = `First Party Truth scanner (+${SITE_URL})`;
const SCAN_TIMEOUT_MS = 5000;

export function normalizeDomain(raw: string | null | undefined): string | null {
  const domain = raw?.toLowerCase().trim().replace(/^https?:\/\//, '').replace(/\/.*$/, '');
  if (!domain || !DOMAIN_PATTERN.test(domain)) return null;
  return domain;
}

/** True when the hostname resolves to a private, loopback, link local or other non public address. */
export async function isBlockedHost(domain: string): Promise<boolean> {
  try {
    await assertPublicHost(domain);
    return false;
  } catch (err) {
    // DNS failures are not a policy refusal; the fetches will simply fail.
    return err instanceof BlockedTargetError;
  }
}

export async function fetchJson(url: string): Promise<{ ok: boolean; status: number; json?: unknown }> {
  const res = await safeFetch(url, {
    userAgent: UA,
    accept: 'application/json,text/plain;q=0.9,*/*;q=0.5',
    timeoutMs: SCAN_TIMEOUT_MS,
  });
  if (!res.ok || res.truncated) return { ok: false, status: res.status };
  try {
    return { ok: true, status: res.status, json: JSON.parse(res.body) };
  } catch {
    return { ok: false, status: res.status };
  }
}

async function pageStatus(url: string): Promise<number> {
  const res = await safeFetch(url, { userAgent: UA, timeoutMs: SCAN_TIMEOUT_MS, headOnly: true });
  return res.status;
}

export interface ScanResult {
  domain: string;
  scanned_at: string;
  corrections: {
    grade: string;
    file_found: boolean;
    page_status: number;
    records: number | null;
  };
  offers: {
    grade: string;
    file_found: boolean;
    page_status: number;
    no_active_codes: boolean | null;
    live_offers: number | null;
    retired_codes: number | null;
  };
  ooc: {
    grade: string;
    note: string;
  };
}

export async function scanDomain(domain: string): Promise<ScanResult> {
  if (await isBlockedHost(domain)) {
    throw new BlockedTargetError(`${domain} resolves to a private or internal network address.`);
  }
  const [corrWellKnown, corrRoot, corrPage, offersWellKnown, offersTxt, offersPage] = await Promise.all([
    fetchJson(`https://${domain}/.well-known/corrections.json`),
    fetchJson(`https://${domain}/corrections.json`),
    pageStatus(`https://${domain}/corrections`),
    fetchJson(`https://${domain}/.well-known/offers.json`),
    fetchJson(`https://${domain}/offers.txt`),
    pageStatus(`https://${domain}/offers`),
  ]);

  const corrFile = corrWellKnown.ok ? corrWellKnown : corrRoot.ok ? corrRoot : null;
  const corrData = corrFile?.json as { version?: string; records?: unknown[] } | undefined;
  const corrValidish = !!corrData && corrData.version === '1.0' && Array.isArray(corrData.records);

  const offersFile = offersWellKnown.ok ? offersWellKnown : offersTxt.ok ? offersTxt : null;
  const offersData = offersFile?.json as
    | { version?: string; no_active_codes?: boolean; live_offers?: unknown[]; retired_codes?: unknown[] }
    | undefined;
  const offersValidish = !!offersData && offersData.version === '1.0' && typeof offersData.no_active_codes === 'boolean';

  return {
    domain,
    scanned_at: new Date().toISOString(),
    corrections: {
      grade: corrValidish ? 'adopted' : corrFile ? 'file-invalid' : corrPage === 200 ? 'page-only' : 'missing',
      file_found: !!corrFile,
      page_status: corrPage,
      records: corrValidish ? corrData!.records!.length : null,
    },
    offers: {
      grade: offersValidish ? 'adopted' : offersFile ? 'file-invalid' : offersPage === 200 ? 'page-only' : 'missing',
      file_found: !!offersFile,
      page_status: offersPage,
      no_active_codes: offersValidish ? offersData!.no_active_codes! : null,
      live_offers: offersValidish && Array.isArray(offersData!.live_offers) ? offersData!.live_offers!.length : null,
      retired_codes: offersValidish && Array.isArray(offersData!.retired_codes) ? offersData!.retired_codes!.length : null,
    },
    ooc: {
      grade: 'not-detectable',
      note: 'OOC/1 is a survey side practice. It cannot be detected by crawling; adopt it by standardizing your post purchase question.',
    },
  };
}
