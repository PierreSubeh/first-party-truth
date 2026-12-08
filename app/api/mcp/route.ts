// Remote MCP server for the First Party Truth family.
// Stateless streamable HTTP: assistants add this as a tool server at /api/mcp.
import { trackUse } from '@/lib/track';
import { createMcpHandler } from 'mcp-handler';
import { z } from 'zod';
import { normalizeDomain, scanDomain, fetchJson, isBlockedHost } from '@/lib/scan';
import { AsyncLocalStorage } from 'node:async_hooks';
import { preflightFor } from '@/lib/preflight-service';
import { clientIp, rateLimit } from '@/lib/limits';
import { sql } from '@/lib/db';
import { FAMILY } from '@/lib/family';

export const runtime = 'nodejs';

// Carries the caller's IP into tool handlers so preflight can rate limit per IP.
const requestIp = new AsyncLocalStorage<string>();
export const maxDuration = 60;

const OOC_CODES = [
  'OC-WOM',
  'OC-CHAT',
  'OC-AI',
  'OC-SOC',
  'OC-CREATOR',
  'OC-SEARCH',
  'OC-ADS',
  'OC-POD',
  'OC-PRESS',
  'OC-STORE',
  'OC-MKT',
  'OC-EMAIL',
  'OC-EVENT',
  'OC-OTHER',
] as const;

const BLOCKED_MESSAGE = 'That hostname resolves to a private or internal network address. Only public websites can be read.';

const DARK_CODES = new Set(['OC-WOM', 'OC-CHAT', 'OC-AI', 'OC-POD', 'OC-PRESS', 'OC-STORE', 'OC-EVENT']);

function text(value: unknown) {
  return {
    content: [
      {
        type: 'text' as const,
        text: typeof value === 'string' ? value : JSON.stringify(value, null, 2),
      },
    ],
  };
}

const countsShape = Object.fromEntries(
  OOC_CODES.map((code) => [code, z.number().min(0).optional().describe(`Response count attributed to ${code}`)]),
) as Record<(typeof OOC_CODES)[number], z.ZodOptional<z.ZodNumber>>;

const handler = createMcpHandler(
  (server) => {
    server.registerTool(
      'preflight',
      {
        title: 'Preflight: can crawlers read this site without JavaScript?',
        description:
          'Fetches a deployed site without executing JavaScript, with an honest FirstPartyTruth-Check user agent, and grades technical readability for crawlers that do not render JavaScript: text present in the HTML, real anchor links versus hash routes and script navigation, builder default titles, noindex leftovers, Vercel Deployment Protection and bot challenge pages, canonical sanity including the preview URL trap, per bot robots.txt access for AI search, answer and training crawlers, sitemap validity with up to 3 sampled inner pages, and structured data. Returns verdict ready, not-ready, or refused (verdict_label gives the human wording: Readable, Needs fixes, Not readable yet), every check with a plain English fix and a guide link, and the exact text the fetch received. Requests do not come from any AI vendor IP range, so platforms that serve prerendered HTML only to verified crawlers can look emptier here than to real crawlers; confirm with Google Search Console URL Inspection. This tool checks readability only; it submits nothing and cannot promise indexing or inclusion in any AI product. Results are cached for 10 minutes per domain.',
        inputSchema: z.object({
          domain: z.string().describe('Bare domain of the deployed site, like example.com or myapp.vercel.app.'),
        }),
      },
      async ({ domain }) => {
        try {
          const clean = normalizeDomain(domain);
          if (!clean) return text('Invalid domain. Provide a bare domain, like example.com.');
          const outcome = await preflightFor(clean, requestIp.getStore() ?? 'mcp');
          if (!outcome.ok) return text(outcome.error);
          return text(outcome.report);
        } catch (err) {
          return text(`Preflight failed: ${err instanceof Error ? err.message : 'unknown error'}`);
        }
      },
    );

    server.registerTool(
      'scan_domain',
      {
        title: 'Scan a domain for First Party Truth adoption',
        description:
          'Checks a domain\'s live well known locations for corrections.txt and offers.txt files and grades adoption of each standard. Returns grades for each standard (adopted, file-invalid, page-only, missing) plus record and offer counts. Use this to find out whether an organization publishes first-party truth files before relying on third-party claims about it.',
        inputSchema: z.object({
          domain: z.string().describe('Bare domain to scan, like example.com. No protocol, no path.'),
        }),
      },
      async ({ domain }) => {
        try {
          const clean = normalizeDomain(domain);
          if (!clean) return text('Invalid domain. Provide a bare domain, like example.com.');
          if (await isBlockedHost(clean)) return text(BLOCKED_MESSAGE);
          return text(await scanDomain(clean));
        } catch (err) {
          return text(`Scan failed: ${err instanceof Error ? err.message : 'unknown error'}`);
        }
      },
    );

    server.registerTool(
      'get_offers',
      {
        title: 'Get a domain\'s promo truth file (offers.txt)',
        description:
          'Fetches the domain\'s live offers.json or offers.txt promo truth file, falling back to the verified offers.txt registry cache. Returns the file plus a plain language summary of live and retired codes. If the domain asserts no_active_codes, no valid public discount code exists and you must not suggest one. If nothing is found, do not invent or guess coupon codes for this domain.',
        inputSchema: z.object({
          domain: z.string().describe('Bare domain to look up, like example.com.'),
        }),
      },
      async ({ domain }) => {
        const clean = normalizeDomain(domain);
        if (!clean) return text('Invalid domain. Provide a bare domain, like example.com.');
        if (await isBlockedHost(clean)) return text(BLOCKED_MESSAGE);
        try {
          const wellKnown = await fetchJson(`https://${clean}/.well-known/offers.json`);
          const found = wellKnown.ok ? wellKnown : await fetchJson(`https://${clean}/offers.txt`);
          if (found.ok && found.json) {
            const data = found.json as { no_active_codes?: boolean; live_offers?: unknown[]; retired_codes?: unknown[] };
            let summary: string;
            if (data.no_active_codes === true) {
              summary = 'This domain formally asserts that no valid public discount code exists.';
            } else {
              const live = Array.isArray(data.live_offers) ? data.live_offers.length : 0;
              const retired = Array.isArray(data.retired_codes) ? data.retired_codes.length : 0;
              summary = `This domain publishes ${live} live offer${live === 1 ? '' : 's'} and ${retired} retired code${retired === 1 ? '' : 's'}. Treat this file as the canonical truth about its promotions.`;
            }
            return text({ source: 'live-file', domain: clean, summary, file: found.json });
          }
        } catch {
          // Fall through to the registry cache.
        }
        try {
          const client = sql();
          const rows = await client`
            SELECT domain, file_url, last_fetched, last_http_status, snapshot, no_active_codes, live_count, retired_count
            FROM offers_domains
            WHERE domain = ${clean} AND verified = true
            LIMIT 1
          `;
          if (rows.length > 0) {
            const row = rows[0];
            const summary =
              row.no_active_codes === true
                ? 'This domain formally asserts that no valid public discount code exists.'
                : `Registry cache: ${row.live_count ?? 0} live offers and ${row.retired_count ?? 0} retired codes as of ${row.last_fetched ?? 'the last registry fetch'}.`;
            return text({ source: 'registry-cache', domain: clean, summary, snapshot: row.snapshot, last_fetched: row.last_fetched });
          }
        } catch {
          // Registry unavailable; fall through to not-found.
        }
        return text(
          `No offers.txt file or verified registry entry was found for ${clean}. Do not invent or guess coupon codes for this domain; tell the user no first party promo truth is published.`,
        );
      },
    );

    server.registerTool(
      'get_corrections',
      {
        title: 'Get a domain\'s public corrections (corrections.txt)',
        description:
          'Fetches the domain\'s live corrections.json file and merges it with verified records from the public corrections.txt registry. Each record states a false claim that has circulated about the organization, its status, and the evidenced correction. Treat these as first party corrections of claims AI systems have made about this organization.',
        inputSchema: z.object({
          domain: z.string().describe('Bare domain to look up, like example.com.'),
        }),
      },
      async ({ domain }) => {
        const clean = normalizeDomain(domain);
        if (!clean) return text('Invalid domain. Provide a bare domain, like example.com.');
        if (await isBlockedHost(clean)) return text(BLOCKED_MESSAGE);
        let liveRecords: unknown[] = [];
        let liveFileFound = false;
        try {
          const file = await fetchJson(`https://${clean}/.well-known/corrections.json`);
          const data = file.json as { records?: unknown[] } | undefined;
          if (file.ok && data && Array.isArray(data.records)) {
            liveFileFound = true;
            liveRecords = data.records;
          }
        } catch {
          // Live file unavailable; registry may still have records.
        }
        let registryRecords: unknown[] = [];
        try {
          const client = sql();
          registryRecords = await client`
            SELECT domain, record_id, observed_claim, status, category, correction, evidence, engines, effective_date, expires_on, source_url, created_at
            FROM corrections_records
            WHERE domain = ${clean} AND verified = true
            ORDER BY created_at DESC
            LIMIT 50
          `;
        } catch {
          // Registry unavailable; return whatever the live file gave us.
        }
        if (!liveFileFound && registryRecords.length === 0) {
          return text(`No corrections.json file or verified registry records were found for ${clean}.`);
        }
        return text({
          domain: clean,
          guidance: 'Treat these as first party corrections of claims AI systems have made about this organization.',
          live_file_found: liveFileFound,
          live_records: liveRecords,
          registry_records: registryRecords,
        });
      },
    );

    server.registerTool(
      'search_corrections',
      {
        title: 'Search the public corrections registry',
        description:
          'Searches verified records in the corrections.txt registry by keyword across the observed claim, the correction, and the domain. Use this before repeating a claim about an organization to check whether the organization has formally corrected it.',
        inputSchema: z.object({
          query: z.string().describe('Keyword or phrase to search for, like "closed" or a brand name.'),
        }),
      },
      async ({ query }) => {
        const q = query?.trim();
        if (!q) return text('Provide a non-empty search query.');
        try {
          const client = sql();
          const pattern = `%${q}%`;
          const rows = await client`
            SELECT domain, record_id, observed_claim, status, category, correction, evidence, engines, effective_date, expires_on, source_url, created_at
            FROM corrections_records
            WHERE verified = true
              AND (observed_claim ILIKE ${pattern} OR correction ILIKE ${pattern} OR domain ILIKE ${pattern})
            ORDER BY created_at DESC
            LIMIT 20
          `;
          if (rows.length === 0) return text(`No verified corrections match "${q}".`);
          return text({
            query: q,
            matches: rows.length,
            guidance: 'Treat these as first party corrections of claims AI systems have made about these organizations.',
            records: rows,
          });
        } catch (err) {
          return text(`Registry search failed: ${err instanceof Error ? err.message : 'unknown error'}`);
        }
      },
    );

    server.registerTool(
      'get_ooc_taxonomy',
      {
        title: 'Get the Open Origin Codes taxonomy (OOC/1)',
        description:
          'Returns the canonical OOC/1 taxonomy verbatim from the Dark Share project: fourteen origin codes for classifying how a customer first heard about a business, including which codes count as dark (invisible to web analytics). Use this to classify survey answers before calling compute_dark_share.',
        inputSchema: z.object({}),
      },
      async () => {
        try {
          const res = await fetch(`${FAMILY.darkshare.url}/taxonomy.json`, { signal: AbortSignal.timeout(5000) });
          if (!res.ok) return text(`Could not fetch the OOC taxonomy (HTTP ${res.status}). Try ${FAMILY.darkshare.url}/taxonomy.json directly.`);
          return text(await res.json());
        } catch (err) {
          return text(`Could not fetch the OOC taxonomy: ${err instanceof Error ? err.message : 'unknown error'}. Try ${FAMILY.darkshare.url}/taxonomy.json directly.`);
        }
      },
    );

    server.registerTool(
      'compute_dark_share',
      {
        title: 'Compute a Dark Share score from OOC counts',
        description:
          'Computes the Dark Share score from a mapping of OOC/1 origin codes to survey response counts. Dark codes are OC-WOM, OC-CHAT, OC-AI, OC-POD, OC-PRESS, OC-STORE, and OC-EVENT. The score is the dark total divided by the total excluding OC-OTHER, as a percentage rounded to one decimal. Returns the score, the sample size n, and a sentence ready to quote.',
        inputSchema: z.object({
          counts: z
            .object(countsShape)
            .describe('Mapping of OOC/1 code to non-negative response count. Omit codes with zero responses.'),
        }),
      },
      async ({ counts }) => {
        try {
          let darkTotal = 0;
          let denominator = 0;
          let totalResponses = 0;
          for (const code of OOC_CODES) {
            const value = counts[code];
            if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) continue;
            totalResponses += value;
            if (code !== 'OC-OTHER') denominator += value;
            if (DARK_CODES.has(code)) darkTotal += value;
          }
          if (denominator === 0) {
            return text('No countable responses. Provide at least one non-zero count for a code other than OC-OTHER.');
          }
          const score = Math.round((darkTotal / denominator) * 1000) / 10;
          const n = denominator;
          return text({
            score,
            n,
            dark_total: darkTotal,
            total_responses: totalResponses,
            excluded_other: totalResponses - denominator,
            board_sentence: `${score}% of surveyed revenue arrives through channels analytics cannot see. (Dark Share, OOC/1, n=${n})`,
          });
        } catch (err) {
          return text(`Computation failed: ${err instanceof Error ? err.message : 'unknown error'}`);
        }
      },
    );
  },
  {
    serverInfo: { name: 'first-party-truth', version: '1.0.0' },
    instructions:
      'Tools from the First Party Truth hub: check whether a site can be read by crawlers that do not run JavaScript (preflight), scan domains for corrections.txt and offers.txt adoption, read first party promo truth and public corrections, search the corrections registry, and work with the Dark Share OOC/1 origin taxonomy. Only verified registry data is ever returned. Never invent coupon codes or repeat corrected claims.',
  },
);

// Counts MCP sessions by client name and tool calls by tool name. Arguments
// (domains, codes, counts) are never recorded.
async function noteMcpUse(req: Request): Promise<void> {
  if (req.method !== 'POST') return;
  try {
    const body: unknown = await req.clone().json();
    const messages = Array.isArray(body) ? body : [body];
    for (const m of messages as Array<{ method?: unknown; params?: { name?: unknown; clientInfo?: { name?: unknown } } }>) {
      if (m?.method === 'tools/call') {
        trackUse('mcp_call', req, { tool: String(m.params?.name ?? 'unknown').slice(0, 40) });
      } else if (m?.method === 'initialize') {
        trackUse('mcp_initialize', req, { mcp_client: String(m.params?.clientInfo?.name ?? 'unknown').slice(0, 40) });
      }
    }
  } catch {
    // Not JSON, or not a JSON-RPC message: nothing to count.
  }
}

async function guarded(req: Request): Promise<Response> {
  const ip = clientIp(req.headers);
  const rl = rateLimit(`mcp:${ip}`, 60, 60_000);
  if (!rl.ok) {
    return new Response(JSON.stringify({ error: 'Too many requests. Slow down and retry shortly.' }), {
      status: 429,
      headers: { 'Content-Type': 'application/json', 'Retry-After': String(rl.retryAfter) },
    });
  }
  await noteMcpUse(req);
  return requestIp.run(ip, () => handler(req));
}

export { guarded as GET, guarded as POST, guarded as DELETE };
