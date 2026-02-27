import { chromium, Browser, Page } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { writeFileSync, mkdirSync } from 'fs';
import { join } from 'path';
import type { WCAGLevel, AccessibilityIssue, PageResult } from './types.js';

// Map WCAG levels to axe-core tags
const LEVEL_TAGS: Record<WCAGLevel, string[]> = {
  'A': ['wcag2a', 'wcag21a'],
  'AA': ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
  'AAA': ['wcag2a', 'wcag2aa', 'wcag2aaa', 'wcag21a', 'wcag21aa', 'wcag21aaa']
};

export class AccessibilityScanner {
  private browser: Browser | null = null;
  private outputDir: string;

  constructor(outputDir: string = './reports') {
    this.outputDir = outputDir;
    mkdirSync(outputDir, { recursive: true });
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

  async scanPage(url: string, level: WCAGLevel): Promise<PageResult> {
    if (!this.browser) throw new Error('Browser not initialized. Call init() first.');

    // axe-playwright requires using context, not direct browser.newPage()
    const context = await this.browser.newContext();
    const page = await context.newPage();
    
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
      
      // Take screenshot
      const screenshotName = `screenshot-${Date.now()}.png`;
      const screenshotPath = join(this.outputDir, screenshotName);
      await page.screenshot({ path: screenshotPath, fullPage: true });

      // Run axe analysis with WCAG level filter
      const tags = LEVEL_TAGS[level];
      const results = await new AxeBuilder({ page })
        .withTags(tags)
        .analyze();

      // Transform results
      const issues: AccessibilityIssue[] = results.violations.map(v => ({
        id: v.id,
        impact: v.impact as AccessibilityIssue['impact'],
        description: v.description,
        help: v.help,
        helpUrl: v.helpUrl,
        wcagTags: v.tags.filter(t => t.startsWith('wcag')),
        nodes: v.nodes.map(n => ({
          html: n.html,
          target: n.target as string[],
          failureSummary: n.failureSummary || '',
          suggestedFix: this.generateFix(v.id, n.html)
        }))
      }));

      return {
        url,
        timestamp: new Date().toISOString(),
        level,
        screenshotPath,
        issues,
        passes: results.passes.length,
        violations: results.violations.length,
        incomplete: results.incomplete.length
      };
    } finally {
      await page.close();
      await context.close();
    }
  }

  private generateFix(ruleId: string, html: string): string {
    // Common fixes based on rule ID
    const fixes: Record<string, (html: string) => string> = {
      'image-alt': (h) => h.replace(/<img/g, '<img alt="Descripción de la imagen"'),
      'button-name': (h) => h.replace(/<button>/g, '<button aria-label="Acción del botón">'),
      'link-name': (h) => h.replace(/<a /g, '<a aria-label="Destino del enlace" '),
      'color-contrast': () => '/* Aumentar contraste: usar color de texto más oscuro o fondo más claro */\ncolor: #1a1a1a;\nbackground-color: #ffffff;',
      'label': (h) => h.includes('<input') ? h.replace(/<input/g, '<label for="input-id">Etiqueta</label>\n<input id="input-id"') : h,
      'html-has-lang': () => '<html lang="es">',
      'document-title': () => '<title>Título descriptivo de la página</title>',
      'meta-viewport': () => '<meta name="viewport" content="width=device-width, initial-scale=1">',
      'heading-order': () => '/* Asegurar jerarquía correcta: h1 → h2 → h3 (sin saltar niveles) */',
      'region': (h) => h.replace(/<div/g, '<main'),
    };

    const fixFn = fixes[ruleId];
    if (fixFn) {
      return fixFn(html);
    }
    return '/* Revisar documentación WCAG para esta regla */';
  }

  // Highlight elements with issues and take annotated screenshot
  async captureHighlightedScreenshot(page: Page, selectors: string[], outputPath: string): Promise<void> {
    await page.evaluate((sels) => {
      sels.forEach(sel => {
        try {
          const el = document.querySelector(sel);
          if (el) {
            (el as HTMLElement).style.outline = '3px solid red';
            (el as HTMLElement).style.outlineOffset = '2px';
          }
        } catch {}
      });
    }, selectors);
    
    await page.screenshot({ path: outputPath, fullPage: true });
  }
}
