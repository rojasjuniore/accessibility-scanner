# 🔍 AccessibilityScanner WCAG

Scanner de accesibilidad web basado en WCAG 2.1/2.2 con Playwright + axe-core.

## Features

- ✅ **Selector de nivel WCAG**: A (mínimo), AA (estándar), AAA (máximo)
- ✅ **Modo página única o crawl completo**
- ✅ **Reporte HTML detallado** con:
  - Elemento afectado (selector CSS + código)
  - Regla WCAG violada
  - Impacto (crítico/serio/moderado/menor)
  - **Sugerencia de código corregido**
  - Link a documentación
- ✅ **Screenshots** de cada página

## Instalación

```bash
cd accessibility-scanner
npm install
npx playwright install chromium
```

## Uso

### Escanear una página (nivel AA por defecto)

```bash
npm run scan -- https://example.com
```

### Especificar nivel WCAG

```bash
# Nivel A (mínimo)
npm run scan -- https://example.com --level A

# Nivel AA (estándar - recomendado)
npm run scan -- https://example.com --level AA

# Nivel AAA (máximo)
npm run scan -- https://example.com --level AAA
```

### Escanear sitio completo (crawl)

```bash
# Crawl hasta 10 páginas (default)
npm run scan -- https://example.com --mode crawl

# Crawl hasta 50 páginas
npm run scan -- https://example.com --mode crawl --max-pages 50
```

### Opciones completas

```bash
npm run scan -- <url> [opciones]

Opciones:
  -l, --level <level>       Nivel WCAG: A, AA o AAA (default: AA)
  -m, --mode <mode>         Modo: single o crawl (default: single)
  -p, --max-pages <number>  Máx páginas en crawl (default: 10)
  -o, --output <dir>        Directorio de reportes (default: ./reports)
  -h, --help               Mostrar ayuda
```

## Output

El reporte HTML se genera en `./reports/report-{timestamp}.html` e incluye:

1. **Resumen ejecutivo** con contadores por severidad
2. **Por cada página escaneada**:
   - URL y timestamp
   - Lista de violaciones ordenadas por impacto
   - Por cada violación:
     - Badge de impacto (Crítico/Serio/Moderado/Menor)
     - Descripción del problema
     - Tags WCAG (ej: WCAG2A, WCAG21AA)
     - Código HTML del elemento afectado
     - Selector CSS para encontrarlo
     - **💡 Sugerencia de corrección** con código corregido
     - Link a documentación de axe-core

## Ejemplo de salida CLI

```
🔍 AccessibilityScanner WCAG

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  URL:        https://example.com
  Nivel:      AA
  Modo:       Página única
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

🔬 Analizando accesibilidad...

  [1/1] https://example.com
       ✗ 3 problemas encontrados

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📊 Resumen

  Páginas analizadas:  1
  Total problemas:     3

  ● Críticos:    0
  ● Serios:      1
  ● Moderados:   2
  ● Menores:     0

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

📄 Reporte generado: ./reports/report-1709123456789.html
```

## Reglas WCAG incluidas por nivel

### Nivel A
- `image-alt` - Imágenes con texto alternativo
- `button-name` - Botones con nombre accesible
- `link-name` - Enlaces con texto descriptivo
- `label` - Inputs con labels asociados
- `html-has-lang` - Atributo lang en HTML

### Nivel AA (incluye A +)
- `color-contrast` - Contraste mínimo 4.5:1
- `meta-viewport` - Viewport con zoom permitido
- `heading-order` - Jerarquía de headings correcta

### Nivel AAA (incluye AA +)
- Contraste mejorado 7:1
- Más reglas de navegación y lectura

## Stack técnico

| Componente | Tecnología |
|------------|------------|
| Browser automation | Playwright |
| Motor de análisis | axe-core |
| CLI | Commander.js |
| Styling | Chalk |
| Runtime | Node.js + TypeScript |

## Próximas features (roadmap)

- [ ] Integración CI/CD (GitHub Actions)
- [ ] Histórico de escaneos
- [ ] Comparación entre scans
- [ ] Simulador de discapacidades visuales
- [ ] Export a PDF
- [ ] API REST
- [ ] Dashboard web

---

Creado con 🦞 por Junior Claw
