import React, { useEffect, useId, useMemo, useState } from 'react';
import { Check, Code2, Copy, Cpu, Download, Eye, GitBranch, SunMoon } from 'lucide-react';
import { desktopBridge } from '../services/bridge';

/**
 * Sanitizes an SVG string by stripping scriptable elements, event handlers,
 * and dangerous URI schemes while keeping vector schematic primitives intact.
 */
function sanitizeSvg(rawSvg: string): string | null {
  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(rawSvg.trim(), 'image/svg+xml');
    const parseErr = doc.querySelector('parsererror');
    const svgEl = doc.documentElement;
    if (parseErr || !svgEl || svgEl.tagName.toLowerCase() !== 'svg') {
      return null;
    }

    const forbiddenTags = ['script', 'foreignobject', 'iframe', 'object', 'embed', 'link', 'meta'];
    for (const tag of forbiddenTags) {
      svgEl.querySelectorAll(tag).forEach((el) => el.remove());
    }

    const allNodes = [svgEl, ...Array.from(svgEl.querySelectorAll('*'))];
    for (const el of allNodes) {
      for (const attr of Array.from(el.attributes)) {
        const name = attr.name.toLowerCase();
        const val = attr.value.trim().toLowerCase();
        if (name.startsWith('on')) {
          el.removeAttribute(attr.name);
        } else if (
          (name === 'href' || name === 'xlink:href' || name === 'src') &&
          (val.startsWith('javascript:') || val.startsWith('data:text/html'))
        ) {
          el.removeAttribute(attr.name);
        }
      }
    }

    if (!svgEl.getAttribute('viewBox')) {
      const w = parseFloat(svgEl.getAttribute('width') || '600') || 600;
      const h = parseFloat(svgEl.getAttribute('height') || '360') || 360;
      svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
    }

    svgEl.removeAttribute('width');
    svgEl.removeAttribute('height');
    svgEl.setAttribute('style', 'max-width: 100%; width: 100%; height: auto; display: block;');

    return new XMLSerializer().serializeToString(svgEl);
  } catch {
    return null;
  }
}

export const MermaidBlock: React.FC<{
  code: string;
  isStreaming?: boolean;
}> = ({ code, isStreaming }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [svgOutput, setSvgOutput] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const trimmed = code.trim();
    if (!trimmed || isStreaming) return;

    (async () => {
      try {
        const mermaidMod = await import('mermaid');
        const mermaid = mermaidMod.default;
        const isDark = document.documentElement.classList.contains('dark');
        mermaid.initialize({
          startOnLoad: false,
          securityLevel: 'strict',
          theme: isDark ? 'dark' : 'default',
          fontFamily: 'Vazirmatn, system-ui, sans-serif'
        });
        const { svg } = await mermaid.render(`mmd_${uid}_${Date.now()}`, trimmed);
        if (!cancelled) {
          setSvgOutput(svg);
          setRenderError(null);
        }
      } catch (err) {
        if (!cancelled) {
          setRenderError(err instanceof Error ? err.message : 'Diagram render error');
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [code, uid, isStreaming]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSaveSvg = async () => {
    if (!svgOutput) return;
    await desktopBridge.exportFile(svgOutput, `diagram-${Date.now()}.svg`, [
      { name: 'SVG Image', extensions: ['svg'] }
    ]);
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-sm">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 font-medium">
          <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>دیاگرام / Mermaid</span>
        </div>
        <div className="flex items-center gap-1">
          {svgOutput && (
            <button
              type="button"
              onClick={handleSaveSvg}
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>SVG</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowCode((v) => !v)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
          >
            {showCode ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
            <span>{showCode ? 'نمودار' : 'کد'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {showCode || isStreaming || renderError || !svgOutput ? (
        <div className="overflow-x-auto bg-[var(--code-bg)] p-3.5 font-mono text-xs text-zinc-200" dir="ltr">
          {renderError && !showCode && !isStreaming && (
            <div className="mb-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 font-sans text-[11px] text-amber-400">
              نمایش کد خام نمودار (ساختار استاندارد Mermaid تکمیل نشد)
            </div>
          )}
          <pre className="m-0 whitespace-pre">{code}</pre>
        </div>
      ) : (
        <div
          className="flex justify-center overflow-x-auto p-4 [&_svg]:max-w-full"
          dir="ltr"
          dangerouslySetInnerHTML={{ __html: svgOutput }}
        />
      )}
    </div>
  );
};

export const SvgDiagramBlock: React.FC<{ code: string }> = ({ code }) => {
  const [showCode, setShowCode] = useState(false);
  const [lightCanvas, setLightCanvas] = useState(true);
  const [copied, setCopied] = useState(false);

  const sanitized = useMemo(() => sanitizeSvg(code), [code]);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  const handleSaveSvg = async () => {
    await desktopBridge.exportFile(sanitized || code, `circuit-${Date.now()}.svg`, [
      { name: 'SVG Vector', extensions: ['svg'] }
    ]);
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--bg-primary)] shadow-sm">
      <div className="flex items-center justify-between border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 font-medium">
          <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>شماتیک مدار / SVG</span>
        </div>
        <div className="flex items-center gap-1">
          {sanitized && !showCode && (
            <button
              type="button"
              onClick={() => setLightCanvas((v) => !v)}
              title="تغییر رنگ پس‌زمینه"
              className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
            >
              <SunMoon className="h-3.5 w-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={handleSaveSvg}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
          >
            <Download className="h-3.5 w-3.5" />
            <span>SVG</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCode((v) => !v)}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
          >
            {showCode ? <Eye className="h-3.5 w-3.5" /> : <Code2 className="h-3.5 w-3.5" />}
            <span>{showCode ? 'مدار' : 'کد'}</span>
          </button>
          <button
            type="button"
            onClick={handleCopy}
            className="flex items-center gap-1 rounded-md px-2 py-1 text-[11px] hover:bg-[var(--bg-hover)]"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-500" /> : <Copy className="h-3.5 w-3.5" />}
          </button>
        </div>
      </div>

      {showCode || !sanitized ? (
        <div className="overflow-x-auto bg-[var(--code-bg)] p-3.5 font-mono text-xs text-zinc-200" dir="ltr">
          <pre className="m-0 whitespace-pre">{code}</pre>
        </div>
      ) : (
        <div
          className={`flex justify-center overflow-x-auto p-4 transition ${
            lightCanvas ? 'bg-[#fcfcfd] text-zinc-900' : 'bg-[#121216] text-zinc-100'
          }`}
          dir="ltr"
          dangerouslySetInnerHTML={{ __html: sanitized }}
        />
      )}
    </div>
  );
};

export const AsciiCircuitBlock: React.FC<{ code: string }> = ({ code }) => {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    await navigator.clipboard.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1600);
  };

  return (
    <div className="my-3.5 overflow-hidden rounded-2xl border border-[var(--border-color)] bg-[var(--code-bg)] shadow-sm">
      <div className="flex items-center justify-between bg-[var(--code-header)] px-3.5 py-2 text-xs text-zinc-400">
        <div className="flex items-center gap-2 font-medium">
          <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>مدار / شماتیک متنی</span>
        </div>
        <button
          type="button"
          onClick={handleCopy}
          className="flex items-center gap-1 rounded-md px-2 py-1 text-xs text-zinc-300 hover:bg-white/10 hover:text-white"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
          <span>{copied ? 'کپی شد' : 'کپی'}</span>
        </button>
      </div>
      <div
        dir="ltr"
        className="overflow-x-auto p-4 font-mono text-[13px] text-zinc-100"
        style={{ lineHeight: 1.18, letterSpacing: 0 }}
      >
        <pre className="m-0 whitespace-pre">{code}</pre>
      </div>
    </div>
  );
};
