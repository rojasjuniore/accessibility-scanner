import { writeFileSync } from 'fs';
import { join } from 'path';
import type { ScanReport, AccessibilityIssue, PageResult } from './types.js';

const IMPACT_COLORS: Record<string, string> = {
  critical: '#dc2626',
  serious: '#ea580c',
  moderate: '#ca8a04',
  minor: '#65a30d'
};

const IMPACT_LABELS: Record<string, string> = {
  critical: 'Crítico',
  serious: 'Serio',
  moderate: 'Moderado',
  minor: 'Menor'
};

export function generateHtmlReport(report: ScanReport, outputPath: string): string {
  const html = `
<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Reporte de Accesibilidad - ${report.options.url}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; color: #1e293b; line-height: 1.6; }
    .container { max-width: 1200px; margin: 0 auto; padding: 2rem; }
    header { background: linear-gradient(135deg, #1e40af 0%, #7c3aed 100%); color: white; padding: 2rem; border-radius: 12px; margin-bottom: 2rem; }
    header h1 { font-size: 1.75rem; margin-bottom: 0.5rem; }
    header p { opacity: 0.9; }
    .meta { display: flex; gap: 2rem; margin-top: 1rem; font-size: 0.875rem; }
    .meta span { background: rgba(255,255,255,0.2); padding: 0.25rem 0.75rem; border-radius: 4px; }
    .summary { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem; margin-bottom: 2rem; }
    .stat { background: white; padding: 1.5rem; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); text-align: center; }
    .stat-value { font-size: 2rem; font-weight: 700; }
    .stat-label { font-size: 0.875rem; color: #64748b; margin-top: 0.25rem; }
    .stat.critical .stat-value { color: #dc2626; }
    .stat.serious .stat-value { color: #ea580c; }
    .stat.moderate .stat-value { color: #ca8a04; }
    .stat.minor .stat-value { color: #65a30d; }
    .stat.passes .stat-value { color: #16a34a; }
    .page-section { background: white; border-radius: 8px; box-shadow: 0 1px 3px rgba(0,0,0,0.1); margin-bottom: 1.5rem; overflow: hidden; }
    .page-header { background: #f1f5f9; padding: 1rem 1.5rem; border-bottom: 1px solid #e2e8f0; display: flex; justify-content: space-between; align-items: center; }
    .page-header h2 { font-size: 1rem; font-weight: 600; }
    .page-header a { color: #3b82f6; font-size: 0.875rem; }
    .issue { border-bottom: 1px solid #e2e8f0; padding: 1.5rem; }
    .issue:last-child { border-bottom: none; }
    .issue-header { display: flex; align-items: center; gap: 1rem; margin-bottom: 1rem; }
    .impact-badge { padding: 0.25rem 0.75rem; border-radius: 4px; font-size: 0.75rem; font-weight: 600; color: white; text-transform: uppercase; }
    .issue-title { font-weight: 600; }
    .issue-description { color: #64748b; font-size: 0.875rem; margin-bottom: 1rem; }
    .wcag-tags { display: flex; gap: 0.5rem; margin-bottom: 1rem; }
    .wcag-tag { background: #e0e7ff; color: #3730a3; padding: 0.125rem 0.5rem; border-radius: 4px; font-size: 0.75rem; font-weight: 500; }
    .node { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; padding: 1rem; margin-top: 1rem; }
    .node-label { font-size: 0.75rem; font-weight: 600; color: #64748b; margin-bottom: 0.5rem; text-transform: uppercase; }
    .code-block { background: #1e293b; color: #e2e8f0; padding: 1rem; border-radius: 4px; font-family: 'Monaco', 'Menlo', monospace; font-size: 0.8rem; overflow-x: auto; white-space: pre-wrap; word-break: break-all; }
    .fix-block { background: #ecfdf5; border: 1px solid #86efac; padding: 1rem; border-radius: 4px; margin-top: 0.5rem; }
    .fix-block .node-label { color: #166534; }
    .fix-code { font-family: 'Monaco', 'Menlo', monospace; font-size: 0.8rem; color: #166534; white-space: pre-wrap; }
    .help-link { display: inline-flex; align-items: center; gap: 0.25rem; color: #3b82f6; font-size: 0.875rem; margin-top: 1rem; }
    .screenshot { margin-top: 1rem; }
    .screenshot img { max-width: 100%; height: auto; border: 1px solid #e2e8f0; border-radius: 4px; }
    .no-issues { padding: 2rem; text-align: center; color: #16a34a; }
    footer { text-align: center; padding: 2rem; color: #64748b; font-size: 0.875rem; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>🔍 Reporte de Accesibilidad WCAG</h1>
      <p>${report.options.url}</p>
      <div class="meta">
        <span>Nivel: ${report.options.level}</span>
        <span>Modo: ${report.options.mode === 'single' ? 'Página única' : 'Sitio completo'}</span>
        <span>Páginas: ${report.summary.totalPages}</span>
        <span>Fecha: ${new Date(report.startTime).toLocaleString('es-CO')}</span>
      </div>
    </header>

    <div class="summary">
      <div class="stat critical">
        <div class="stat-value">${report.summary.criticalCount}</div>
        <div class="stat-label">Críticos</div>
      </div>
      <div class="stat serious">
        <div class="stat-value">${report.summary.seriousCount}</div>
        <div class="stat-label">Serios</div>
      </div>
      <div class="stat moderate">
        <div class="stat-value">${report.summary.moderateCount}</div>
        <div class="stat-label">Moderados</div>
      </div>
      <div class="stat minor">
        <div class="stat-value">${report.summary.minorCount}</div>
        <div class="stat-label">Menores</div>
      </div>
      <div class="stat passes">
        <div class="stat-value">${report.pages.reduce((acc, p) => acc + p.passes, 0)}</div>
        <div class="stat-label">Reglas OK</div>
      </div>
    </div>

    ${report.pages.map(page => renderPageSection(page)).join('')}

    <footer>
      <p>Generado por AccessibilityScanner • Motor: axe-core • Estándar: WCAG 2.1/2.2</p>
    </footer>
  </div>
</body>
</html>
  `.trim();

  writeFileSync(outputPath, html);
  return outputPath;
}

function renderPageSection(page: PageResult): string {
  if (page.issues.length === 0) {
    return `
    <div class="page-section">
      <div class="page-header">
        <h2>${page.url}</h2>
        <a href="${page.url}" target="_blank">Abrir página ↗</a>
      </div>
      <div class="no-issues">✅ No se encontraron problemas de accesibilidad para el nivel ${page.level}</div>
    </div>`;
  }

  return `
  <div class="page-section">
    <div class="page-header">
      <h2>${page.url}</h2>
      <a href="${page.url}" target="_blank">Abrir página ↗</a>
    </div>
    ${page.issues.map(issue => renderIssue(issue)).join('')}
  </div>`;
}

function renderIssue(issue: AccessibilityIssue): string {
  const color = IMPACT_COLORS[issue.impact] || '#64748b';
  const label = IMPACT_LABELS[issue.impact] || issue.impact;

  return `
  <div class="issue">
    <div class="issue-header">
      <span class="impact-badge" style="background: ${color}">${label}</span>
      <span class="issue-title">${escapeHtml(issue.help)}</span>
    </div>
    <p class="issue-description">${escapeHtml(issue.description)}</p>
    <div class="wcag-tags">
      ${issue.wcagTags.map(tag => `<span class="wcag-tag">${tag.toUpperCase()}</span>`).join('')}
    </div>
    ${issue.nodes.map(node => `
    <div class="node">
      <div class="node-label">Elemento afectado</div>
      <div class="code-block">${escapeHtml(node.html)}</div>
      <div class="node-label" style="margin-top: 0.75rem;">Selector CSS</div>
      <div class="code-block">${escapeHtml(node.target.join(' > '))}</div>
      <div class="node-label" style="margin-top: 0.75rem;">Problema</div>
      <p style="font-size: 0.875rem; color: #64748b;">${escapeHtml(node.failureSummary)}</p>
      ${node.suggestedFix ? `
      <div class="fix-block">
        <div class="node-label">💡 Sugerencia de corrección</div>
        <div class="fix-code">${escapeHtml(node.suggestedFix)}</div>
      </div>` : ''}
    </div>`).join('')}
    <a class="help-link" href="${issue.helpUrl}" target="_blank">📚 Ver documentación completa →</a>
  </div>`;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
