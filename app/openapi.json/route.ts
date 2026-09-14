import { NextResponse } from 'next/server';
import { SITE_URL } from '@/lib/site';

export function GET() {
  const doc = {
    openapi: '3.1.0',
    info: {
      title: 'First Party Truth hub API',
      version: '1.0.0',
      description:
        'Open API for the First Party Truth standards family: grade any domain across corrections.txt, offers.txt, and OOC/1, and discover every standard and endpoint. A live MCP server is also available at /api/mcp (streamable HTTP) with tools scan_domain, get_offers, get_corrections, search_corrections, get_ooc_taxonomy, compute_dark_share. Agent documentation: ' +
        `${SITE_URL}/agents`,
      contact: { email: 'hello@xfirm.io' },
      license: { name: 'CC0-1.0', identifier: 'CC0-1.0' },
    },
    servers: [{ url: SITE_URL }],
    paths: {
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
            '400': { description: 'Malformed domain' },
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
