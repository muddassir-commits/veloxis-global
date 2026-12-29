import { readdirSync, readFileSync } from 'node:fs';

// Archived posts (docs/BLOG.md): "draft": true + "archivedTo": "<live slug>" in post.json takes the page
// offline and sends its old URL to the closest live post. Remove both lines to bring the post back.
function archivedPosts() {
  const dir = 'content/blog';
  const map = {};
  for (const d of readdirSync(dir, { withFileTypes: true })) {
    if (!d.isDirectory() || d.name.startsWith('_')) continue;
    try {
      const meta = JSON.parse(readFileSync(`${dir}/${d.name}/post.json`, 'utf8'));
      if (meta.draft && meta.archivedTo) map[`/blog/${d.name}`] = `/blog/${meta.archivedTo}`;
    } catch {
      // A broken post.json is reported by blog:check; it must not stop the build.
    }
  }
  return map;
}

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  compress: true,
  poweredByHeader: false,

  images: {
    // Vercel Hobby image-optimization quota ran out (15 Dec 2026: /_next/image
    // returned HTTP 402, images showed as empty boxes). Serve files from /public
    // as they are; they are already sized for the web.
    unoptimized: true,
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920],
    // Next 16 only serves listed qualities; the site uses 75 (default), 80 and 85.
    qualities: [75, 80, 85],
    // All images are local files in /public. No remote hosts are allowed, so the
    // image optimizer cannot be used to fetch or resize third-party images.
  },
  experimental: {
    optimizePackageImports: ['framer-motion', 'lucide-react'],
  },

  // Long cache for fonts and images (Next.js and Vercel already cache /_next/static).
  // Vercel sets these automatically but explicit config ensures consistency
  // across any deployment target.
  async headers() {
    return [
      {
        // Security headers for every response (HSTS is added by Vercel).
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=()' },
          { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
        ],
      },
      {
        // Free tools: shared result links (?url=...) and tool APIs are never indexed (canonical = clean URL).
        source: '/tools/:path*',
        has: [{ type: 'query', key: 'url' }],
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, follow' }],
      },
      {
        source: '/api/tools/:path*',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
      {
        source: '/fonts/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/images/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        source: '/favicon.ico',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
    ];
  },
  // Every removed or moved URL 301s to its closest live match.
  async redirects() {
    const map = {
      // Pricing is no longer published; the free audit page replaces it
      '/pricing': '/free-audit',
      // Case study removed 18 Dec 2026 (campaign stopped, no result to show)
      '/case-studies/google-ads-launch-new-wellness-centre': '/case-studies',
      // Industries (8 Nov 2026): /industries is a hub for three niches; old niche URLs go to the closest one
      '/industries/saas': '/industries',
      '/industries/healthcare': '/industries/local-business',
      '/industries/coaching-consulting': '/industries',
      '/industries/education': '/industries',
      '/industries/restaurant-food': '/industries/local-business',
      '/industries/fitness-wellness': '/industries/local-business',
      '/industries/msme-small-business': '/industries/local-business',
      '/industries/non-profit': '/industries',
      '/industries/travel-tourism': '/industries',
      '/industries/legal-professional': '/industries/local-business',
      // Niche pages moved under /industries (8 Nov 2026)
      '/d2c': '/industries/ecommerce',
      '/local-business': '/industries/local-business',

      // Legacy services → current services
      '/services/content-marketing': '/services/high-converting-landing-pages',
      '/services/web-design-development': '/services/high-converting-landing-pages',
      '/services/paid-advertising-performance-marketing': '/services/paid-ads',
      '/services/google-ads-ppc': '/services/paid-ads',
      '/services/b2b-lead-generation-sales': '/services/paid-ads',
      '/services/analytics-tracking-attribution': '/services/paid-ads',
      '/services/email-marketing': '/services/ai-automation',
      '/services/ai-automation-systems': '/services/ai-automation',
      '/services/audits-consulting-strategy': '/free-audit',
      '/services/brand-strategy-positioning': '/services',
      '/services/ecommerce-catalog-services': '/services',
      '/services/industry-specific-marketing': '/services',
      '/services/training-education': '/about',

      // City pages and lead magnet
      '/digital-marketing-agency-delhi': '/digital-marketing-agency-noida',
      '/free-seo-audit': '/tools/website-audit',
      '/author/muddassir-ali': '/about',

      // Old placeholder case studies (removed Sept 2026). Real case studies live at /case-studies since 22 Nov 2026.
      '/case-studies/delhi-real-estate-developer': '/case-studies',
      '/case-studies/noida-ecommerce-skincare': '/case-studies',
      '/case-studies/noida-edtech-lead-generation': '/case-studies',
      '/case-studies/lucknow-healthcare-leads': '/case-studies',
      '/case-studies/kanpur-fabrics-b2b': '/case-studies',
      '/testimonials': '/playbooks',

      // Blog
      '/blog/google-ads-vs-meta-ads-roi-india': '/blog/google-ads-vs-meta-ads-real-estate-india',
      '/blog/seo-in-2026-whats-changed-for-indian-businesses': '/blog/real-estate-seo-india',
      '/blog/how-to-optimize-google-business-profile-2026': '/blog/google-business-profile-checklist',
      '/blog/real-extate-slogans-taglines': '/blog/real-estate-slogans-taglines',
      '/blog/content-marketing-eeat-framework': '/blog',
      '/blog/instagram-reels-funnel-local-brands': '/blog',
      '/blog/meta-performance-max-best-practices': '/blog',
    };
    return Object.entries({ ...map, ...archivedPosts() }).map(([source, destination]) => ({
      source,
      destination,
      permanent: true,
    }));
  },
};

export default nextConfig;
