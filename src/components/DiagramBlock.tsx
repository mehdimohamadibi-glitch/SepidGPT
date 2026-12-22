import React, { useEffect, useId, useMemo, useState } from 'react';
import {
  Check,
  Code2,
  Copy,
  Cpu,
  Download,
  Eye,
  GitBranch,
  SunMoon,
  Maximize2
} from 'lucide-react';
import { desktopBridge } from '../services/bridge';
import { renderMermaid, sanitizeSvg, svgImageUrl } from '../services/diagrams';

export const MermaidBlock: React.FC<{
  code: string;
  isStreaming?: boolean;
  onPreviewImage?: (image: { url: string; caption?: string }) => void;
}> = ({ code, isStreaming, onPreviewImage }) => {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const [svgOutput, setSvgOutput] = useState<string>('');
  const [renderError, setRenderError] = useState<string | null>(null);
  const [showCode, setShowCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [dark, setDark] = useState(() => document.documentElement.classList.contains('dark'));
  useEffect(() => {
    const observer = new MutationObserver(() =>
      setDark(document.documentElement.classList.contains('dark'))
    );
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    let cancelled = false;
    const trimmed = code.trim();
    if (!trimmed || isStreaming) return;

    (async () => {
      try {
        const svg = await renderMermaid(`mmd_${uid}_${Date.now()}`, trimmed, dark);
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
  }, [code, uid, isStreaming, dark]);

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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 font-medium">
          <GitBranch className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>دیاگرام / Mermaid</span>
        </div>
        <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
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
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {showCode || isStreaming || renderError || !svgOutput ? (
        <div
          className="overflow-x-auto bg-[var(--code-bg)] p-3.5 font-mono text-xs text-zinc-200"
          dir="ltr"
        >
          {renderError && !showCode && !isStreaming && (
            <div className="mb-2 rounded-lg bg-amber-500/15 px-2.5 py-1.5 font-sans text-[11px] text-amber-400">
              نمایش کد خام نمودار (ساختار استاندارد Mermaid تکمیل نشد)
            </div>
          )}
          <pre className="m-0 whitespace-pre">{code}</pre>
        </div>
      ) : (
        <div className="flex justify-center overflow-x-auto p-4 [&_svg]:max-w-full" dir="ltr">
          <button
            type="button"
            title="بزرگ‌نمایی نمودار"
            className="diagram-preview"
            onClick={() => onPreviewImage?.({ url: svgImageUrl(svgOutput), caption: 'Mermaid' })}
          >
            <img src={svgImageUrl(svgOutput)} alt="نمودار Mermaid" />
            <span>
              <Maximize2 size={16} /> بزرگ‌نمایی
            </span>
          </button>
        </div>
      )}
    </div>
  );
};

export const SvgDiagramBlock: React.FC<{
  code: string;
  onPreviewImage?: (image: { url: string; caption?: string }) => void;
}> = ({ code, onPreviewImage }) => {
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
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-color)] bg-[var(--bg-secondary)] px-3.5 py-2 text-xs text-[var(--text-secondary)]">
        <div className="flex items-center gap-2 font-medium">
          <Cpu className="h-3.5 w-3.5 text-[var(--accent)]" />
          <span>شماتیک مدار / SVG</span>
        </div>
        <div className="flex shrink-0 items-center gap-1 whitespace-nowrap">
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
            {copied ? (
              <Check className="h-3.5 w-3.5 text-emerald-500" />
            ) : (
              <Copy className="h-3.5 w-3.5" />
            )}
          </button>
        </div>
      </div>

      {showCode || !sanitized ? (
        <div
          className="overflow-x-auto bg-[var(--code-bg)] p-3.5 font-mono text-xs text-zinc-200"
          dir="ltr"
        >
          <pre className="m-0 whitespace-pre">{code}</pre>
        </div>
      ) : (
        <div
          className={`flex justify-center overflow-x-auto p-4 transition ${
            lightCanvas ? 'bg-[#fcfcfd] text-zinc-900' : 'bg-[#121216] text-zinc-100'
          }`}
          dir="ltr"
        >
          <button
            type="button"
            title="بزرگ‌نمایی مدار"
            className="diagram-preview"
            onClick={() => onPreviewImage?.({ url: svgImageUrl(sanitized), caption: 'SVG' })}
          >
            <img src={svgImageUrl(sanitized)} alt="شماتیک مدار" />
            <span>
              <Maximize2 size={16} /> بزرگ‌نمایی
            </span>
          </button>
        </div>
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
          {copied ? (
            <Check className="h-3.5 w-3.5 text-emerald-400" />
          ) : (
            <Copy className="h-3.5 w-3.5" />
          )}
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
