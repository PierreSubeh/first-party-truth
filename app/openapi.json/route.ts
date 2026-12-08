import { NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/site';

export function GET() {
  const doc = {
    openapi: '3.1.0',
    info: {
      title: 'First Party Truth hub API',
      version: '1.0.0',
      description:
        'HTTP API for the First Party Truth hub: check how Google and AI crawlers see a domain, draft an llms.txt, grade a domain across corrections.txt, offers.txt and OOC/1, and discover every standard and endpoint. Every endpoint that fetches a site only reads public http and https addresses and is rate limited per IP. A live MCP server is also available at /api/mcp (streamable HTTP) with tools preflight, scan_domain, get_offers, get_corrections, search_corrections, get_ooc_taxonomy, compute_dark_share. Agent documentation: ' +
        `${SITE_URL}/agents`,
      contact: { email: 'hello@xfirm.io' },
      license: { name: 'CC0-1.0', identifier: 'CC0-1.0' },
    },
    servers: [{ url: SITE_URL }],
    paths: {
      '/api/preflight': {
        get: {
          summary: 'Check how Google and AI crawlers see a domain',
          operationId: 'preflight',
          description:
            'Fetches the homepage without running JavaScript, reads robots.txt rules for each major crawler, and checks meta robots, X-Robots-Tag, canonical, title, crawlable links and the XML sitemap. Results are cached for 10 minutes per domain. Nothing is stored beyond that.',
          parameters: [
            { name: 'domain', in: 'query', required: true, schema: { type: 'string' }, example: 'example.com' },
          ],
          responses: {
            '200': { description: 'Preflight report with a verdict, individual checks and the raw HTML text' },
            '400': { description: 'Malformed domain, or a hostname that resolves to a private or internal address' },
            '429': { description: 'Rate limit reached; see the Retry-After header' },
          },
        },
      },
      '/api/llms-txt': {
        get: {
          summary: 'Draft an llms.txt file from a domain sitemap',
          operationId: 'llmsTxtFromDomain',
          description:
            'Reads the sitemap, collects page titles and descriptions for up to 40 pages, and drafts an llms.txt in the llmstxt.org format. No major search or answer engine has confirmed that it reads llms.txt; treat the file as optional.',
          parameters: [
            { name: 'domain', in: 'query', required: true, schema: { type: 'string' }, example: 'example.com' },
            { name: 'format', in: 'query', required: false, schema: { type: 'string', enum: ['json', 'text'] }, description: 'Use text to receive only the file as text/plain.' },
          ],
          responses: {
            '200': { description: 'The drafted llms.txt and the pages it was built from' },
            '400': { description: 'Malformed domain, or a hostname that resolves to a private or internal address' },
            '422': { description: 'The site could not be read' },
            '429': { description: 'Rate limit reached; see the Retry-After header' },
          },
        },
        post: {
          summary: 'Draft an llms.txt file from a list of URLs',
          operationId: 'llmsTxtFromUrls',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['urls'],
                  properties: { urls: { type: 'array', items: { type: 'string', format: 'uri' }, maxItems: 200 } },
                },
                example: { urls: ['https://example.com/', 'https://example.com/about'] },
              },
            },
          },
          responses: {
            '200': { description: 'The drafted llms.txt and the pages it was built from' },
            '400': { description: 'Malformed body, or a URL that is not a public http or https address' },
            '422': { description: 'The pages could not be read' },
            '429': { description: 'Rate limit reached; see the Retry-After header' },
          },
        },
      },
      '/api/scan': {
        get: {
          summary: 'Grade a domain across all three standards',
          operationId: 'scanDomain',
          description:
            'Fetches the live well known locations on the domain and reports adoption of corrections.txt and offers.txt. OOC/1 is survey side and cannot be detected by crawling. Nothing is stored.',
          parameters: [
            { name: 'domain', in: 'query', required: true, schema: { type: 'string' }, example: 'example.com' },
          ],
          responses: {
            '200': { description: 'Grade report for the domain' },
            '400': { description: 'Malformed domain, or a hostname that resolves to a private or internal address' },
            '429': { description: 'Rate limit reached; see the Retry-After header' },
          },
        },
      },
      '/.well-known/first-party-truth.json': {
        get: {
          summary: 'Machine readable family index',
          operationId: 'familyIndex',
          description:
            'One document listing every standard, its specification, schema, well known location, registry API, and per standard guidance for agents.',
          responses: { '200': { description: 'The family index' } },
        },
      },
      '/api/mcp': {
        post: {
          summary: 'MCP server endpoint (JSON-RPC over streamable HTTP)',
          operationId: 'mcp',
          description:
            'Model Context Protocol server. Connect an AI assistant with: claude mcp add --transport http first-party-truth ' +
            `${SITE_URL}/api/mcp`,
          responses: { '200': { description: 'JSON-RPC response stream' } },
        },
      },
    },
  };
  return NextResponse.json(doc, { headers: { 'Access-Control-Allow-Origin': '*' } });
}
