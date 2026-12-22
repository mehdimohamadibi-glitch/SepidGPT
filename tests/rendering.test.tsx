import { describe, expect, it } from 'vitest';
import { renderToStaticMarkup } from 'react-dom/server';
import { MarkdownRenderer, preprocessLatexAndStructure } from '../src/components/MarkdownRenderer';
import { sanitizeSvg } from '../src/services/diagrams';

describe('scientific Markdown', () => {
  it('preserves matrix environments already inside inline math', () => {
    const input = 'ماتریس $\\begin{pmatrix}a & b \\\\ c & d\\end{pmatrix}$ است.';
    expect(preprocessLatexAndStructure(input)).toBe(input);
    const html = renderToStaticMarkup(<MarkdownRenderer content={input} />);
    expect(html).toContain('katex');
    expect(html).not.toContain('katex-error');
  });
  it('renders Persian, display math, inline math, tables, and code without losing structure', () => {
    const html = renderToStaticMarkup(
      <MarkdownRenderer
        content={
          'متغیر \\(x^2\\) است.\n\n\\[\\frac{1}{2}\\]\n\n| A | B |\n|---|---|\n| 0 | 1 |\n\n```python\nx = 2\nprint(x)\n```'
        }
      />
    );
    expect(html).toContain('katex-display');
    expect(html).toContain('<table');
    expect(html).toContain('dir="rtl"');
    expect(html).toContain('<pre');
    expect(html).not.toContain('katex-error');
  });
  it('leaves inline math inside prose, tables and lists inline', () => {
    const input = 'تابع $f(x) = \\frac{1}{x}$ را در نظر بگیر.';
    expect(preprocessLatexAndStructure(input)).toBe(input);
    expect(preprocessLatexAndStructure('| $x = \\frac{1}{2}$ |\n|---|')).not.toContain('$$');
  });
  it('protects complete and streaming code fences from math normalization', () => {
    for (const code of [
      '```tex\n\\[x\\]\n```',
      '```tex\n\\[x\\]',
      '~~~tex\n\\[x\\]\n~~~',
      '`\\(x\\)`'
    ]) {
      expect(preprocessLatexAndStructure(code)).toBe(code);
    }
  });
  it('blocks active HTML and unsafe links, while exposing Markdown image previews', () => {
    const html = renderToStaticMarkup(
      <MarkdownRenderer
        content={
          '<script>alert(1)</script>\n\n[bad](javascript:alert)\n\n![photo](https://example.com/test.png)'
        }
      />
    );
    expect(html).not.toContain('<script>');
    expect(html).not.toContain('href="javascript:');
    expect(html).toContain('cursor-zoom-in');
    expect(html).toContain('referrerPolicy="no-referrer"');
  });
});
describe('SVG isolation', () => {
  it('removes scripts, handlers, embedded HTML, remote references and animation', () => {
    const svg = sanitizeSvg(
      '<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"><script>alert(1)</script><foreignObject><div>bad</div></foreignObject><image href="https://evil.test/a"/><animate attributeName="href"/><path d="M0 0L20 20"/><use href="javascript:alert(1)"/></svg>'
    );
    expect(svg).toContain('viewBox');
    expect(svg).toContain('<path');
    for (const bad of [
      'script',
      'onload',
      'foreignObject',
      '<image',
      '<animate',
      'javascript:',
      'evil.test'
    ])
      expect(svg).not.toContain(bad);
  });
  it('rejects invalid XML and non-SVG roots', () => {
    expect(sanitizeSvg('<div>hello</div>')).toBe(null);
    expect(sanitizeSvg('<svg><path></svg>')).toBe(null);
  });
});
