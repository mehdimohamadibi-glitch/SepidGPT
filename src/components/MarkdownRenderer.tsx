import React, { useMemo, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import rehypeKatex from 'rehype-katex';
import rehypeHighlight from 'rehype-highlight';
import { Check, Copy, Table as TableIcon, Terminal } from 'lucide-react';
import { desktopBridge } from '../services/bridge';
import { AsciiCircuitBlock, MermaidBlock, SvgDiagramBlock } from './DiagramBlock';
import 'katex/dist/katex.min.css';

interface MarkdownRendererProps {
  content: string;
  isStreaming?: boolean;
  copyCodeLabel?: string;
  copiedLabel?: string;
  onPreviewImage?: (image: { url: string; caption?: string }) => void;
}

const LATEX_ENV_REGEX =
  /\\begin\{(equation\*?|align\*?|aligned|gather\*?|multline\*?|cases|pmatrix|bmatrix|vmatrix|matrix|array)\}[\s\S]*?\\end\{\1\}/g;

const BRACKET_MATH_LINE_REGEX =
  /^[ \t]*\[\s*([^\n]*\\(?:int|iint|iiint|oint|frac|dfrac|tfrac|sqrt|sum|prod|lim|cdot|times|div|pm|mp|leq|geq|neq|approx|equiv|infty|alpha|beta|gamma|delta|theta|lambda|sigma|omega|pi|partial|nabla|vec|hat|bar|overline|underline|mathrm|mathbf|mathcal|text|left|right|begin)[^\n]*)\s*\][ \t]*$/gm;

const PERSIAN_CHAR_REGEX = /[\u0600-\u06FF]/;
const BOX_DRAWING_REGEX = /[\u2500-\u257F]/;

function isLikelyAsciiCircuit(code: string): boolean {
  if (BOX_DRAWING_REGEX.test(code)) return true;
  const lines = code.split('\n');
  let wireLines = 0;
  for (const line of lines) {
    if (
      /(\+[-=]{2,}|[-=]{3,}\+|---\[|\]---|^\s*\|.*\|\s*$|\(\s*[VvIi~+-]\s*\)|\/\/\\|\\\\\/)/.test(
        line
      )
    ) {
      wireLines++;
    }
  }
  return wireLines >= 2;
}

function wrapUnfencedAsciiCircuits(text: string): string {
  const lines = text.split('\n');
  const out: string[] = [];
  let buf: string[] = [];

  const isCircuitLine = (line: string) => {
    if (!line.trim()) return false;
    if (line.trim().startsWith('|') && line.includes('|', 1)) {
      // Distinguish Markdown tables from circuit boxes: Markdown table rows usually have text + multiple pipes
      const isBox = BOX_DRAWING_REGEX.test(line) || /\+[-+]+\+/.test(line);
      if (!isBox) return false;
    }
    return (
      BOX_DRAWING_REGEX.test(line) ||
      /^[ \t]*(\+[-=+]+|---\[|\[[A-Za-z0-9_]+\]---|\|[ \t]*[\w()\[\]+-\\/| ]*\|[ \t]*$)/.test(line)
    );
  };

  const flushBuf = () => {
    if (buf.length >= 3) {
      out.push('', '```circuit', ...buf, '```', '');
    } else {
      out.push(...buf);
    }
    buf = [];
  };

  for (const line of lines) {
    if (isCircuitLine(line)) {
      buf.push(line);
    } else {
      if (buf.length > 0) flushBuf();
      out.push(line);
    }
  }
  if (buf.length > 0) flushBuf();

  return out.join('\n');
}

function extractTextFromChildren(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractTextFromChildren).join('');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractTextFromChildren(node.props.children);
  }
  return '';
}

function getBlockDir(children: React.ReactNode): 'rtl' | 'auto' {
  const txt = extractTextFromChildren(children);
  return PERSIAN_CHAR_REGEX.test(txt) ? 'rtl' : 'auto';
}

/**
 * Normalizes LLM LaTeX delimiters (\[...\], \(...\), bare environments),
 * promotes bare <svg> and un-fenced ASCII circuit diagrams, ensures clean Markdown
 * table spacing, separates inline numbered steps, and promotes heavy inline
 * equations into display equation boxes.
 */
export function preprocessLatexAndStructure(markdown: string): string {
  if (!markdown) return '';
  const segments = markdown.split(/(```[\s\S]*?(?:```|$)|~~~[\s\S]*?(?:~~~|$)|`[^`\n]+`)/g);

  return segments
    .map((segment, index) => {
      if (index % 2 === 1) return segment;

      let out = segment;

      // 0) Promote bare inline <svg ...>...</svg> into fenced svg blocks
      out = out.replace(/<svg\b[^>]*>[\s\S]*?<\/svg>/gi, (svgTag) => {
        return `\n\n\`\`\`svg\n${svgTag.trim()}\n\`\`\`\n\n`;
      });

      // 0b) Wrap un-fenced ASCII circuit diagrams safely before paragraph collapsing
      out = wrapUnfencedAsciiCircuits(out);

      // Re-split in case we just introduced fenced blocks for svg/circuit
      const innerSegs = out.split(/(```[\s\S]*?```)/g);
      return innerSegs
        .map((sub, subIdx) => {
          if (subIdx % 2 === 1) return sub;
          let s = sub;

          // Ensure blank lines around Markdown tables so remark-gfm always parses them
          s = s.replace(/([^\n])\n([ \t]*\|[^\n]+\|\n[ \t]*\|[ \t:|-]+\|)/g, '$1\n\n$2');

          // 1) Convert \[ ... \] display math into $$ ... $$
          s = s.replace(/\\\[([\s\S]*?)\\\]/g, (_match, inner: string) => {
            const cleaned = inner.trim();
            return cleaned ? `\n\n$$\n${cleaned}\n$$\n\n` : '';
          });

          // 2) Convert \( ... \) inline math into $...$
          s = s.replace(/\\\(([\s\S]*?)\\\)/g, (_match, inner: string) => {
            const cleaned = inner.trim();
            return cleaned ? `$${cleaned}$` : '';
          });

          // 3) Convert standalone bracketed LaTeX lines [ \int ... ] into display math
          s = s.replace(BRACKET_MATH_LINE_REGEX, (_match, inner: string) => {
            return `\n\n$$\n${inner.trim()}\n$$\n\n`;
          });

          // 4) Wrap bare \begin{equation}...\end{equation} etc. outside $$...$$
          const envSplit = s.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g);
          s = envSplit
            .map((part, i) => {
              if (i % 2 === 1) return part;
              return part.replace(
                LATEX_ENV_REGEX,
                (envBlock) => `\n\n$$\n${envBlock.trim()}\n$$\n\n`
              );
            })
            .join('');

          // 5) Protect math blocks while formatting inline steps & promoting heavy inline equations
          const mathTokens: string[] = [];
          s = s.replace(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g, (m) => {
            const token = `@@MATH_${mathTokens.length}@@`;
            mathTokens.push(m);
            return token;
          });

          // Break inline step markers ("1. ", "2. ", "۱. ") after punctuation or equations onto separate lines
          s = s.replace(
            /([.،:؟!؛]|@@MATH_\d+@@)[ \t]+([1-9]\d?\.[ \t]+)(?=[\u0600-\u06FFa-zA-Z@@])/g,
            '$1\n\n$2'
          );
          s = s.replace(
            /([.،:؟!؛]|@@MATH_\d+@@)[ \t]+([۱-۹][۰-۹]?\.[ \t]+)(?=[\u0600-\u06FFa-zA-Z@@])/g,
            '$1\n\n$2'
          );

          // Restore math tokens, promoting multi-step / heavy inline equations into clean display boxes
          s = s.replace(
            /@@MATH_(\d+)@@([ \t]*[.,،؛:](?=[ \t]*(?:\n|$|[\u0600-\u06FFa-zA-Z])))?/g,
            (_full, idxStr: string, trailingPunct = '') => {
              const raw = mathTokens[Number(idxStr)];
              if (!raw) return _full;
              if (raw.startsWith('$$')) {
                const inner = raw.slice(2, -2).trim();
                return `\n\n$$\n${inner}\n$$\n\n`;
              }

              const inner = raw.slice(1, -1).trim();
              return `$${inner}$${trailingPunct}`;
            }
          );

          s = s.replace(/\$\$\n\n[ \t]+/g, () => '$$\n\n');
          s = s.replace(/\n{3,}/g, '\n\n');
          return s;
        })
        .join('');
    })
    .join('');
}

interface SectionBlock {
  content: string;
  isCard: boolean;
}

function splitIntoSections(markdown: string): SectionBlock[] {
  const lines = markdown.split('\n');
  const rawSections: string[] = [];
  let current: string[] = [];
  let inFence = false;

  const flush = () => {
    const joined = current.join('\n').trim();
    if (joined) rawSections.push(joined);
    current = [];
  };

  for (const line of lines) {
    if (/^\s*(```|~~~)/.test(line)) {
      inFence = !inFence;
      current.push(line);
      continue;
    }
    if (!inFence) {
      if (/^\s*---\s*$/.test(line)) {
        flush();
        continue;
      }
      if (/^\s*#{2,3}\s+/.test(line) && current.some((l) => l.trim().length > 0)) {
        flush();
      }
    }
    current.push(line);
  }
  flush();

  const headingSections = rawSections.filter((s) => /^\s*#{1,3}\s+/.test(s)).length;
  if (rawSections.length >= 2 && headingSections >= 1) {
    return rawSections.map((s) => ({
      content: s,
      isCard: /^\s*#{1,3}\s+/.test(s)
    }));
  }

  return [{ content: markdown, isCard: false }];
}

const TableBlock: React.FC<{ children?: React.ReactNode }> = ({ children }) => {
  const tableRef = useRef<HTMLTableElement>(null);
  const [copied, setCopied] = useState(false);

  const handleCopyTable = async () => {
    const tableEl = tableRef.current;
    if (!tableEl) return;
    const rows = Array.from(tableEl.querySelectorAll('tr')).map((tr) =>
      Array.from(tr.querySelectorAll('th, td'))
        .map((cell) => (cell.textContent || '').trim().replace(/\s+/g, ' '))
        .join('\t')
    );
    await navigator.clipboard.writeText(rows.join('\n')).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-sm">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-1.5 text-[11px] text-[var(--text-muted)]">
        <span className="flex items-center gap-1.5 font-medium">
          <TableIcon className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>جدول</span>
        </span>
        <button
          type="button"
          onClick={handleCopyTable}
          className="flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
        >
          {copied ? <Check className="h-3 w-3 text-emerald-500" /> : <Copy className="h-3 w-3" />}
          <span>{copied ? 'کپی شد' : 'کپی'}</span>
        </button>
      </div>
      <div className="overflow-x-auto">
        <table ref={tableRef}>{children}</table>
      </div>
    </div>
  );
};

const CodeBlock: React.FC<{
  className?: string;
  children?: React.ReactNode;
  copyCodeLabel: string;
  copiedLabel: string;
}> = ({ className, children, copyCodeLabel, copiedLabel }) => {
  const [copied, setCopied] = useState(false);
  const match = /language-([\w-]+)/.exec(className || '');
  const language = match ? match[1] : 'code';
  const rawCode = extractTextFromChildren(children).replace(/\n$/, '');

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(rawCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-[var(--border-color)] bg-[var(--code-bg)] shadow-sm">
      <div className="flex items-center justify-between bg-[var(--code-header)] px-3.5 py-2 text-xs text-zinc-400">
        <div className="flex items-center gap-2 font-mono">
          <Terminal className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>{language}</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1.5 rounded-md px-2 py-1 text-xs text-zinc-300 transition hover:bg-white/10 hover:text-white"
        >
          {copied ? (
            <>
              <Check className="h-3.5 w-3.5 text-emerald-400" />
              <span className="font-sans">{copiedLabel}</span>
            </>
          ) : (
            <>
              <Copy className="h-3.5 w-3.5" />
              <span className="font-sans">{copyCodeLabel}</span>
            </>
          )}
        </button>
      </div>
      <div className="overflow-x-auto p-3.5 font-mono text-[13px] leading-relaxed" dir="ltr">
        <pre className="!m-0">
          <code className={className}>{children}</code>
        </pre>
      </div>
    </div>
  );
};

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = React.memo(
  ({ content, isStreaming, copyCodeLabel = 'کپی کد', copiedLabel = 'کپی شد', onPreviewImage }) => {
    const sections = useMemo(() => {
      const normalized = preprocessLatexAndStructure(content);
      const withCursor = isStreaming && normalized ? `${normalized} ▍` : normalized;
      return splitIntoSections(withCursor);
    }, [content, isStreaming]);

    const markdownComponents = useMemo(
      () => ({
        pre({ children }: { children?: React.ReactNode }) {
          const child = React.Children.toArray(children)[0];
          if (React.isValidElement<{ className?: string; children?: React.ReactNode }>(child)) {
            const cls = child.props.className || '';
            const langMatch = /language-([\w-]+)/.exec(cls);
            const lang = langMatch ? langMatch[1].toLowerCase() : '';
            const rawCode = extractTextFromChildren(child.props.children).replace(/\n$/, '');

            if (lang === 'mermaid') {
              return (
                <MermaidBlock
                  code={rawCode}
                  isStreaming={isStreaming}
                  onPreviewImage={onPreviewImage}
                />
              );
            }

            if (
              lang === 'svg' ||
              ((lang === 'xml' || lang === 'html' || !lang) &&
                rawCode.trim().startsWith('<svg') &&
                rawCode.trim().endsWith('</svg>'))
            ) {
              return <SvgDiagramBlock code={rawCode} onPreviewImage={onPreviewImage} />;
            }

            if (
              lang === 'circuit' ||
              lang === 'ascii' ||
              ((!lang || lang === 'text' || lang === 'plaintext') && isLikelyAsciiCircuit(rawCode))
            ) {
              return <AsciiCircuitBlock code={rawCode} />;
            }

            return (
              <CodeBlock className={cls} copyCodeLabel={copyCodeLabel} copiedLabel={copiedLabel}>
                {child.props.children}
              </CodeBlock>
            );
          }
          return <pre>{children}</pre>;
        },
        table({ children }: { children?: React.ReactNode }) {
          return <TableBlock>{children}</TableBlock>;
        },
        th({ children }: { children?: React.ReactNode }) {
          return <th dir={getBlockDir(children)}>{children}</th>;
        },
        td({ children }: { children?: React.ReactNode }) {
          return <td dir={getBlockDir(children)}>{children}</td>;
        },
        img({ src, alt }: { src?: string; alt?: string }) {
          if (!src) return null;
          return (
            <span className="markdown-image">
              <button
                type="button"
                className="cursor-zoom-in"
                aria-label={alt || 'بزرگ‌نمایی تصویر'}
                onClick={() => onPreviewImage?.({ url: src, caption: alt })}
              >
                <img
                  src={src}
                  alt={alt || 'تصویر'}
                  loading="lazy"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.alt = 'تصویر در دسترس نیست / Image unavailable';
                  }}
                />
              </button>
              {alt && <span className="block text-xs text-[var(--text-muted)]">{alt}</span>}
            </span>
          );
        },
        a({ href, children }: { href?: string; children?: React.ReactNode }) {
          return (
            <a
              href={href}
              onClick={(e) => {
                if (href) {
                  e.preventDefault();
                  desktopBridge.openExternal(href);
                }
              }}
            >
              {children}
            </a>
          );
        },
        p({ children }: { children?: React.ReactNode }) {
          return <p dir={getBlockDir(children)}>{children}</p>;
        },
        li({ children }: { children?: React.ReactNode }) {
          return <li dir={getBlockDir(children)}>{children}</li>;
        },
        h1({ children }: { children?: React.ReactNode }) {
          return <h1 dir={getBlockDir(children)}>{children}</h1>;
        },
        h2({ children }: { children?: React.ReactNode }) {
          return <h2 dir={getBlockDir(children)}>{children}</h2>;
        },
        h3({ children }: { children?: React.ReactNode }) {
          return <h3 dir={getBlockDir(children)}>{children}</h3>;
        },
        blockquote({ children }: { children?: React.ReactNode }) {
          return <blockquote dir={getBlockDir(children)}>{children}</blockquote>;
        }
      }),
      [copyCodeLabel, copiedLabel, isStreaming, onPreviewImage]
    );

    return (
      <div className="space-y-2.5">
        {sections.map((sec, idx) => (
          <div
            key={idx}
            className={
              sec.isCard
                ? 'section-card markdown-body rounded-2xl border border-[var(--border-color)] bg-[var(--bg-secondary)]/55 px-4 py-3.5 shadow-sm'
                : 'markdown-body'
            }
            dir={PERSIAN_CHAR_REGEX.test(sec.content) ? 'rtl' : 'auto'}
          >
            <ReactMarkdown
              remarkPlugins={[remarkGfm, remarkMath]}
              rehypePlugins={[
                [rehypeKatex, { strict: 'ignore', throwOnError: false }],
                [rehypeHighlight, { detect: false, ignoreMissing: true }]
              ]}
              components={markdownComponents}
            >
              {sec.content}
            </ReactMarkdown>
          </div>
        ))}
      </div>
    );
  }
);
