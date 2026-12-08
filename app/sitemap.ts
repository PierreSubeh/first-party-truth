import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/site';
import { TOOLS } from '@/lib/tools';
import { GUIDES, GUIDE_DATE, guidePath } from '@/lib/guides';

export default function sitemap(): MetadataRoute.Sitemap {
  const updated = new Date(`${GUIDE_DATE}T00:00:00Z`);
  const entry = (path: string, priority: number, lastModified?: Date): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    changeFrequency: 'weekly',
    priority,
    ...(lastModified ? { lastModified } : {}),
  });

  return [
    entry('', 1, updated),
    ...TOOLS.map((t) => entry(t.path, 0.9, updated)),
    entry('/guides', 0.8, updated),
    ...GUIDES.map((g) => entry(guidePath(g.slug), 0.8, updated)),
    entry('/agents', 0.6, updated),
    entry('/about', 0.5),
    entry('/disclosure', 0.5),
    entry('/llms.txt', 0.4, updated),
    entry('/.well-known/first-party-truth.json', 0.4),
  ];
}
