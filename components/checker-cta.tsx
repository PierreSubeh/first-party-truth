// Plain HTML form that sends a domain to the checker. No script required.
export default function CheckerCta({ heading, text }: { heading?: string; text?: string }) {
  return (
    <div className="instrument guide-cta">
      <div className="instrument-head">
        <span>AI visibility checker</span>
        <span>Free</span>
      </div>
      <div className="instrument-body">
        <p style={{ fontFamily: 'var(--serif)', fontSize: 21, color: 'var(--ink)', marginBottom: 6 }}>
          {heading ?? 'See what a crawler without JavaScript receives from your site.'}
        </p>
        <p>
          {text ??
            'The free checker fetches your homepage and up to three sitemap pages without running JavaScript, reads robots.txt for each major AI and search crawler, and links every problem to its fix.'}
        </p>
        <form className="cta-form" action="/ai-visibility-checker" method="get">
          <input type="text" name="url" aria-label="Your domain" placeholder="example.com" inputMode="url" autoCapitalize="none" spellCheck={false} required />
          <button className="btn primary" type="submit">
            Check my site
          </button>
        </form>
      </div>
    </div>
  );
}
