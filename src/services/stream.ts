import type { StreamEventPayload } from '../types';

type StreamUpdate = Omit<StreamEventPayload, 'streamId'>;

/** OpenAI SSE: network chunks need not line up with UTF-8, lines, or event boundaries. */
export async function readCompletionStream(
  body: ReadableStream<Uint8Array>,
  emit: (update: StreamUpdate) => void
): Promise<void> {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let data: string[] = [];
  let usage: StreamEventPayload['usage'];
  let finished = false;
  let terminal = false;

  const dispatch = () => {
    if (!data.length || terminal) return;
    const raw = data.join('\n').trim();
    data = [];
    if (raw === '[DONE]') {
      finished = true;
      terminal = true;
      return;
    }
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      throw new Error('پاسخ استریم نامعتبر است. دوباره تلاش کنید.');
    }
    if (parsed.error) throw new Error(parsed.error.message || 'API stream error');
    if (parsed.usage) {
      usage = {
        promptTokens: parsed.usage.prompt_tokens,
        completionTokens: parsed.usage.completion_tokens,
        totalTokens: parsed.usage.total_tokens
      };
    }
    const choice = parsed.choices?.[0];
    const content = choice?.delta?.content;
    if (typeof content === 'string' && content) emit({ type: 'delta', content });
    // Reasoning is not the final answer. Never merge reasoning_content into it.
    if (choice?.finish_reason) finished = true;
  };
  const line = (value: string) => {
    if (!value) {
      dispatch();
      return;
    }
    if (value.startsWith('data:')) data.push(value.slice(5).replace(/^ /, ''));
  };
  try {
    while (true) {
      const chunk = await reader.read();
      buffer += decoder.decode(chunk.value, { stream: !chunk.done });
      const lines = buffer.split(/\r?\n/);
      buffer = lines.pop() || '';
      for (const value of lines) line(value);
      if (terminal) break;
      if (chunk.done) {
        if (buffer) line(buffer);
        dispatch();
        break;
      }
    }
    if (!finished) throw new Error('ارتباط پیش از تکمیل پاسخ قطع شد. پاسخ دریافت‌شده حفظ شد.');
    emit({ type: 'done', usage });
  } finally {
    await reader.cancel().catch(() => {});
    reader.releaseLock();
  }
}
