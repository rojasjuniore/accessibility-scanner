#!/usr/bin/env node
import { program } from 'commander';
import chalk from 'chalk';
import { AccessibilityScanner } from './scanner.js';
import { SiteCrawler } from './crawler.js';
import { generateHtmlReport } from './reporter.js';
import type { ScanReport, WCAGLevel, ScanMode, PageResult } from './types.js';
import { join } from 'path';
import { mkdirSync } from 'fs';

program
  .name('a11y-scan')
  .description('WCAG Accessibility Scanner - Analiza páginas web según estándares WCAG')
  .version('1.0.0')
  .argument('<url>', 'URL a escanear')
  .option('-l, --level <level>', 'Nivel WCAG: A, AA o AAA', 'AA')
  .option('-m, --mode <mode>', 'Modo: single (una página) o crawl (sitio completo)', 'single')
  .option('-p, --max-pages <number>', 'Máximo de páginas a escanear en modo crawl', '10')
  .option('-o, --output <dir>', 'Directorio de salida para reportes', './reports')
  .action(async (url: string, options) => {
    const level = options.level.toUpperCase() as WCAGLevel;
    const mode = options.mode as ScanMode;
    const maxPages = parseInt(options.maxPages);
    const outputDir = options.output;

    // Validate
    if (!['A', 'AA', 'AAA'].includes(level)) {
      console.error(chalk.red('Error: Nivel debe ser A, AA o AAA'));
      process.exit(1);
    }

    if (!['single', 'crawl'].includes(mode)) {
      console.error(chalk.red('Error: Modo debe ser single o crawl'));
      process.exit(1);
    }

    console.log(chalk.bold('\n🔍 AccessibilityScanner WCAG\n'));
    console.log(chalk.gray('━'.repeat(50)));
    console.log(`  ${chalk.cyan('URL:')}        ${url}`);
    console.log(`  ${chalk.cyan('Nivel:')}      ${level}`);
    console.log(`  ${chalk.cyan('Modo:')}       ${mode === 'single' ? 'Página única' : 'Crawl completo'}`);
    if (mode === 'crawl') {
      console.log(`  ${chalk.cyan('Max páginas:')} ${maxPages}`);
    }
    console.log(chalk.gray('━'.repeat(50)) + '\n');

    mkdirSync(outputDir, { recursive: true });

    const startTime = new Date().toISOString();
    const pages: PageResult[] = [];

    try {
      // Get URLs to scan
      let urls: string[] = [url];
      
      if (mode === 'crawl') {
        console.log(chalk.yellow('📡 Crawleando sitio...'));
        const crawler = new SiteCrawler(url);
        await crawler.init();
        urls = await crawler.crawl(url, maxPages);
        await crawler.close();
        console.log(chalk.green(`✓ Encontradas ${urls.length} páginas\n`));
      }

      // Scan each page
      console.log(chalk.yellow('🔬 Analizando accesibilidad...\n'));
      const scanner = new AccessibilityScanner(outputDir);
      await scanner.init();

      for (let i = 0; i < urls.length; i++) {
        const pageUrl = urls[i];
        console.log(`  [${i + 1}/${urls.length}] ${pageUrl}`);
        
        try {
          const result = await scanner.scanPage(pageUrl, level);
          pages.push(result);
          
          const icon = result.violations === 0 ? '✓' : '✗';
          const color = result.violations === 0 ? chalk.green : chalk.red;
          console.log(color(`       ${icon} ${result.violations} problemas encontrados\n`));
        } catch (error) {
          console.log(chalk.red(`       ✗ Error: ${(error as Error).message}\n`));
        }
      }

      await scanner.close();

      // Generate report
      const report: ScanReport = {
        startTime,
        endTime: new Date().toISOString(),
        options: { url, level, mode, maxPages, outputDir },
        pages,
        summary: {
          totalPages: pages.length,
          totalViolations: pages.reduce((acc, p) => acc + p.violations, 0),
          criticalCount: countByImpact(pages, 'critical'),
          seriousCount: countByImpact(pages, 'serious'),
          moderateCount: countByImpact(pages, 'moderate'),
          minorCount: countByImpact(pages, 'minor')
        }
      };

      const reportPath = join(outputDir, `report-${Date.now()}.html`);
      generateHtmlReport(report, reportPath);

      // Print summary
      console.log(chalk.gray('━'.repeat(50)));
      console.log(chalk.bold('\n📊 Resumen\n'));
      console.log(`  Páginas analizadas:  ${report.summary.totalPages}`);
      console.log(`  Total problemas:     ${report.summary.totalViolations}`);
      console.log();
      console.log(`  ${chalk.red('● Críticos:')}    ${report.summary.criticalCount}`);
      console.log(`  ${chalk.hex('#ea580c')('● Serios:')}      ${report.summary.seriousCount}`);
      console.log(`  ${chalk.yellow('● Moderados:')}   ${report.summary.moderateCount}`);
      console.log(`  ${chalk.green('● Menores:')}     ${report.summary.minorCount}`);
      console.log();
      console.log(chalk.gray('━'.repeat(50)));
      console.log(chalk.bold(`\n📄 Reporte generado: ${reportPath}\n`));

    } catch (error) {
      console.error(chalk.red(`\nError: ${(error as Error).message}`));
      process.exit(1);
    }
  });

function countByImpact(pages: PageResult[], impact: string): number {
  return pages.reduce((acc, page) => {
    return acc + page.issues.filter(i => i.impact === impact).length;
  }, 0);
}

program.parse();
