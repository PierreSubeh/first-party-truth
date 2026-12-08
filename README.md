# First Party Truth

Free tools that show how crawlers and answer engines see your website, practical guides for getting indexed, and the hub for a family of open standards that let a business publish the truth about itself in machine readable form.

**Live site:** https://firstpartytruth.vercel.app

## Free tools

| Tool | What it does |
|---|---|
| [AI visibility checker](https://firstpartytruth.vercel.app/ai-visibility-checker) | Fetches your site the way GPTBot, ClaudeBot and PerplexityBot do (no JavaScript) and checks robots.txt rules for 15 crawlers, noindex, canonicals, sitemaps, links and structured data. |
| [llms.txt generator](https://firstpartytruth.vercel.app/llms-txt-generator) | Builds an llms.txt file from your sitemap or a list of URLs. No major engine has confirmed it reads llms.txt, so treat it as optional. |
| [robots.txt for AI bots](https://firstpartytruth.vercel.app/robots-txt-ai-bots) | Generates robots.txt rules that allow or block search and training crawlers separately. |

## Guides

[Crawled or discovered, currently not indexed](https://firstpartytruth.vercel.app/guides/crawled-currently-not-indexed) ·
[Website not showing up on Google](https://firstpartytruth.vercel.app/guides/website-not-showing-up-on-google) ·
[React SEO](https://firstpartytruth.vercel.app/guides/react-seo) ·
[Lovable SEO](https://firstpartytruth.vercel.app/guides/lovable-seo) ·
[Framer SEO](https://firstpartytruth.vercel.app/guides/framer-seo) ·
[Vercel SEO](https://firstpartytruth.vercel.app/guides/vercel-seo) ·
[Next.js page empty without JavaScript](https://firstpartytruth.vercel.app/guides/nextjs-page-empty-without-javascript) ·
[View a page as Googlebot](https://firstpartytruth.vercel.app/guides/view-page-as-googlebot) ·
[AI crawlers and robots.txt](https://firstpartytruth.vercel.app/guides/ai-crawlers-robots-txt) ·
[How to rank in ChatGPT](https://firstpartytruth.vercel.app/guides/how-to-rank-in-chatgpt)

## For agents: a remote MCP server

Add `https://firstpartytruth.vercel.app/api/mcp` as a remote MCP server (streamable HTTP, no key needed). Tools:

| Tool | Purpose |
|---|---|
| `preflight` | Can crawlers read this site without JavaScript? Returns ready, not ready or refused, with each check. |
| `scan_domain` | Which First Party Truth files a domain publishes. |
| `get_offers` | A store's own statement of valid, dead or absent promo codes (offers.txt). |
| `get_corrections` | A business's published corrections (corrections.txt). |
| `search_corrections` | Search the public corrections registry. |
| `get_ooc_taxonomy` | The 14 Open Origin Codes for "how did you hear about us" answers. |
| `compute_dark_share` | Share of customers who came from channels analytics cannot see. |

REST equivalents: `GET /api/preflight?domain=example.com`, `GET /api/scan?domain=example.com`, `GET /api/llms-txt?domain=example.com`. Full description at [/openapi.json](https://firstpartytruth.vercel.app/openapi.json). Setup notes for Claude, ChatGPT and Cursor at [/agents](https://firstpartytruth.vercel.app/agents).

Every server side fetch of a user supplied address goes through `lib/safe-fetch.ts`, which refuses private, loopback, link local and metadata addresses on the first request and on every redirect.

## The standards

| Standard | What a business publishes | Site and code |
|---|---|---|
| CORRECTIONS/1.0 | Public corrections to false or outdated claims about it | [correctionstxt.vercel.app](https://correctionstxt.vercel.app) · [code](https://github.com/PierreSubeh/corrections-txt) |
| OFFERS/1.0 | Which promo codes are real, which are dead, or that none exist | [offerstxt.vercel.app](https://offerstxt.vercel.app) · [code](https://github.com/PierreSubeh/offers-txt) |
| OOC/1 (Open Origin Codes) | A shared answer set for "how did you hear about us", including channels analytics cannot see | [darkshare-ooc.vercel.app](https://darkshare-ooc.vercel.app) · [code](https://github.com/PierreSubeh/open-origin-codes) |

All are open, free to implement, and carry no certification or fees. See the [disclosure page](https://firstpartytruth.vercel.app/disclosure) for who runs the project and how it is funded.

## Run it locally

```bash
npm install
cp .env.example .env.local   # a Postgres URL enables the registry backed MCP tools
npm run dev
```

Requires Node 20 or later. Built with Next.js 15 (app router) and [mcp-handler](https://github.com/vercel/mcp-handler).

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string for the registry reads (optional; the tools and guides work without it). |
| `SITE_URL` | Public base URL for canonical links and sitemaps. Defaults to the live site. |

## Contributing

Issues and pull requests are welcome. Guides cite primary sources (Google Search Central, the crawler operators' own documentation); please do the same when you correct one.

## License

- Code: [MIT](LICENSE)
- Specification text: [CC BY 4.0](LICENSE-SPEC)
- Registry data and feeds: CC0 1.0

Created by Pierre Subeh.
