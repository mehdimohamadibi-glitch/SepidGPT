import type { ChatSession, Language } from '../types';

const schematic = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 280">
<rect width="640" height="280" rx="16" fill="#f8fafc"/>
<g fill="none" stroke="#334155" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
<path d="M65 70H210V90H280M65 120H180V120H280M210 70V200H280M180 120V230H280"/>
<rect x="280" y="62" width="144" height="86" rx="16"/>
<rect x="280" y="174" width="144" height="86" rx="16"/>
<path d="M424 105H540M424 217H540"/>
</g><g fill="#334155" font-family="sans-serif" font-size="20" text-anchor="middle">
<text x="44" y="77">A</text><text x="44" y="127">B</text>
<text x="352" y="112">XOR</text><text x="352" y="224">AND</text>
<text x="577" y="112">S</text><text x="577" y="224">C</text>
</g><g fill="#b45b40"><circle cx="210" cy="70" r="4"/><circle cx="180" cy="120" r="4"/></g>
<text x="320" y="32" fill="#64748b" text-anchor="middle" font-family="sans-serif" font-size="14">HALF ADDER</text></svg>`;

export function createDemoChat(language: Language): ChatSession {
  const en = language === 'en';
  const time = Date.now();
  return {
    id: `demo-${language}`,
    title: en ? 'Example: a half adder' : 'نمونه: طراحی نیم‌جمع‌کننده',
    createdAt: time,
    updatedAt: time,
    model: 'gpt-4o',
    messages: [
      {
        id: `demo-user-${language}`,
        role: 'user',
        createdAt: time,
        content: en
          ? 'Explain a half adder with equations, a truth table and a circuit diagram.'
          : 'یک نیم‌جمع‌کننده را با فرمول، جدول درستی و مدار منطقی توضیح بده.'
      },
      {
        id: `demo-answer-${language}`,
        role: 'assistant',
        createdAt: time,
        model: 'SepidGPT Demo',
        content: [
          en
            ? 'This is a built-in example, not a live model response. You can try equations, tables and zooming without an API key.'
            : 'این یک نمونهٔ آماده است و از مدل دریافت نشده. بدون کلید API می‌توانی نمایش فرمول، جدول و بزرگ‌نمایی مدار را امتحان کنی.',
          en ? '### Equations' : '### معادلات مدار',
          en
            ? 'A half adder adds two bits, $A$ and $B$. It produces a sum $S$ and a carry $C$.'
            : 'نیم‌جمع‌کننده دو بیت $A$ و $B$ را جمع می‌کند. خروجی $S$ مجموع و خروجی $C$ نقلی است.',
          '$$\nS = A \\oplus B, \\qquad C = A \\cdot B\n$$',
          en ? '### Truth table' : '### جدول درستی',
          '| A | B | S | C |\n|---|---|---|---|\n| 0 | 0 | 0 | 0 |\n| 0 | 1 | 1 | 0 |\n| 1 | 0 | 1 | 0 |\n| 1 | 1 | 0 | 1 |',
          en ? '### Logic diagram' : '### مدار منطقی',
          en
            ? 'Select the diagram to zoom in. On mobile, use two fingers to zoom and drag to pan.'
            : 'روی مدار بزن تا بزرگ باز شود. در موبایل با دو انگشت زوم کن و با کشیدن، تصویر را جابه‌جا کن.',
          '```svg\n' + schematic + '\n```',
          en ? '### Signal flow' : '### مسیر پردازش ورودی',
          '```mermaid\nflowchart LR\n A["A, B"] --> X[XOR]\n A --> D[AND]\n X --> S[Sum]\n D --> C[Carry]\n```',
          en ? '### Implementation' : '### پیاده‌سازی ساده',
          '```python\ndef half_adder(a: bool, b: bool):\n    return a ^ b, a and b\n```'
        ].join('\n\n')
      }
    ]
  };
}
