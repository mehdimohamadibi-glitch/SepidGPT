import DOMPurify from 'dompurify';
import mermaidAsset from '@mermaid-js/tiny/dist/mermaid.tiny.js?url';

interface MermaidApi {
  initialize: (config: Record<string, unknown>) => void;
  render: (id: string, code: string) => Promise<{ svg: string }>;
}
let loading: Promise<MermaidApi> | undefined;
let rendering: Promise<unknown> = Promise.resolve();

function loadMermaid(): Promise<MermaidApi> {
  if (!loading) {
    loading = new Promise<MermaidApi>((resolve, reject) => {
      const script = document.createElement('script');
      script.src = mermaidAsset;
      script.onload = () => {
        const api = (window as unknown as { mermaid?: MermaidApi }).mermaid;
        if (api) resolve(api);
        else {
          script.remove();
          reject(new Error('Diagram engine unavailable'));
        }
      };
      script.onerror = () => {
        script.remove();
        reject(new Error('Diagram engine could not load'));
      };
      document.head.appendChild(script);
    }).catch((error) => {
      loading = undefined;
      throw error;
    });
  }
  return loading;
}

export function renderMermaid(id: string, code: string, dark: boolean): Promise<string> {
  // Mermaid shares global configuration. Serialize theme initialization and rendering.
  const job = rendering
    .catch(() => {})
    .then(async () => {
      const mermaid = await loadMermaid();
      mermaid.initialize({
        startOnLoad: false,
        securityLevel: 'strict',
        suppressErrorRendering: true,
        theme: dark ? 'dark' : 'default',
        fontFamily: 'Vazirmatn, sans-serif',
        htmlLabels: false,
        flowchart: { htmlLabels: false },
        maxTextSize: 50000
      });
      const { svg } = await mermaid.render(id, code);
      const safe = sanitizeSvg(svg);
      if (!safe) throw new Error('Invalid diagram');
      return safe;
    });
  rendering = job;
  return job;
}

export function sanitizeSvg(raw: string): string | null {
  if (raw.length > 500000) return null;
  const original = new DOMParser().parseFromString(raw.trim(), 'image/svg+xml');
  if (original.querySelector('parsererror') || original.documentElement.localName !== 'svg')
    return null;
  const clean = DOMPurify.sanitize(raw, {
    USE_PROFILES: { svg: true, svgFilters: true },
    FORBID_TAGS: ['foreignObject', 'script', 'image', 'a', 'animate', 'animateTransform', 'set'],
    FORBID_ATTR: ['tabindex']
  });
  const doc = new DOMParser().parseFromString(clean, 'image/svg+xml');
  const svg = doc.documentElement;
  if (doc.querySelector('parsererror') || svg.localName !== 'svg') return null;
  for (const el of [svg, ...svg.querySelectorAll('*')]) {
    for (const attr of Array.from(el.attributes)) {
      if (
        (/^(?:href|xlink:href|src)$/i.test(attr.name) && !attr.value.startsWith('#')) ||
        /url\(\s*['"]?(?!#)/i.test(attr.value)
      )
        el.removeAttribute(attr.name);
    }
  }
  if (!svg.hasAttribute('viewBox')) {
    const width = parseFloat(svg.getAttribute('width') || '600') || 600;
    const height = parseFloat(svg.getAttribute('height') || '360') || 360;
    svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
  }
  svg.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  svg.removeAttribute('width');
  svg.removeAttribute('height');
  svg.setAttribute('style', 'width:100%;height:auto;max-width:100%;display:block');
  return new XMLSerializer().serializeToString(svg);
}

export function svgImageUrl(svg: string): string {
  const bytes = new TextEncoder().encode(svg);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return `data:image/svg+xml;base64,${btoa(binary)}`;
}
