import { chromium, Browser } from 'playwright';

export class SiteCrawler {
  private browser: Browser | null = null;
  private visited: Set<string> = new Set();
  private baseUrl: URL;

  constructor(baseUrl: string) {
    this.baseUrl = new URL(baseUrl);
  }

  async init(): Promise<void> {
    this.browser = await chromium.launch({ headless: true });
  }

  async close(): Promise<void> {
    if (this.browser) {
      await this.browser.close();
      this.browser = null;
    }
  }

  async crawl(startUrl: string, maxPages: number = 10): Promise<string[]> {
    if (!this.browser) throw new Error('Browser not initialized');

    const toVisit: string[] = [this.normalizeUrl(startUrl)];
    const found: string[] = [];

    while (toVisit.length > 0 && found.length < maxPages) {
      const url = toVisit.shift()!;
      
      if (this.visited.has(url)) continue;
      this.visited.add(url);

      try {
        const page = await this.browser.newPage();
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
        
        found.push(url);
        console.log(`  Crawled: ${url} (${found.length}/${maxPages})`);

        // Extract links
        const links = await page.evaluate(() => {
          return Array.from(document.querySelectorAll('a[href]'))
            .map(a => (a as HTMLAnchorElement).href)
            .filter(href => href && !href.startsWith('javascript:') && !href.startsWith('#'));
        });

        for (const link of links) {
          const normalized = this.normalizeUrl(link);
          if (normalized && !this.visited.has(normalized) && this.isSameDomain(normalized)) {
            toVisit.push(normalized);
          }
        }

        await page.close();
      } catch (error) {
        console.error(`  Failed to crawl ${url}:`, (error as Error).message);
      }
    }

    return found;
  }

  private normalizeUrl(url: string): string {
    try {
      const parsed = new URL(url);
      // Remove hash and trailing slash
      parsed.hash = '';
      let pathname = parsed.pathname;
      if (pathname.endsWith('/') && pathname.length > 1) {
        pathname = pathname.slice(0, -1);
      }
      parsed.pathname = pathname;
      return parsed.toString();
    } catch {
      return '';
    }
  }

  private isSameDomain(url: string): boolean {
    try {
      const parsed = new URL(url);
      return parsed.hostname === this.baseUrl.hostname;
    } catch {
      return false;
    }
  }
}
