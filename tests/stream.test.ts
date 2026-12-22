import { describe, expect, it } from 'vitest';
import { readCompletionStream } from '../src/services/stream';

function stream(input: string, split = 1) {
  const bytes = new TextEncoder().encode(input);
  return new ReadableStream<Uint8Array>({
    start(controller) {
      for (let i = 0; i < bytes.length; i += split) controller.enqueue(bytes.slice(i, i + split));
      controller.close();
    }
  });
}
const event = (data: unknown) => `data: ${JSON.stringify(data)}\r\n\r\n`;
describe('completion SSE', () => {
  it('preserves Persian UTF-8 across every possible byte boundary and records trailing usage', async () => {
    const updates: unknown[] = [];
    await readCompletionStream(
      stream(
        ': heartbeat\n\n' +
          event({ choices: [{ delta: { content: 'سلام دنیا' } }] }) +
          event({ choices: [{ delta: {}, finish_reason: 'stop' }] }) +
          event({
            choices: [],
            usage: { prompt_tokens: 3, completion_tokens: 2, total_tokens: 5 }
          }) +
          'data: [DONE]\n\n'
      ),
      (value) => updates.push(value)
    );
    expect(updates).toEqual([
      { type: 'delta', content: 'سلام دنیا' },
      { type: 'done', usage: { promptTokens: 3, completionTokens: 2, totalTokens: 5 } }
    ]);
  });
  it('flushes the final event without a trailing newline', async () => {
    const updates: unknown[] = [];
    await readCompletionStream(
      stream(event({ choices: [{ delta: { content: 'ok' } }] }) + 'data: [DONE]', 80),
      (v) => updates.push(v)
    );
    expect(updates).toEqual([
      { type: 'delta', content: 'ok' },
      { type: 'done', usage: undefined }
    ]);
  });
  it('stops reading when DONE arrives even if the server keeps the socket open', async () => {
    let canceled = false;
    const body = new ReadableStream<Uint8Array>({
      start(c) {
        c.enqueue(new TextEncoder().encode('data: [DONE]\n\n'));
      },
      cancel() {
        canceled = true;
      }
    });
    await readCompletionStream(body, () => {});
    expect(canceled).toBe(true);
  });
  it('reports interrupted responses without discarding the partial answer', async () => {
    const updates: unknown[] = [];
    await expect(
      readCompletionStream(stream(event({ choices: [{ delta: { content: 'partial' } }] })), (v) =>
        updates.push(v)
      )
    ).rejects.toThrow();
    expect(updates).toEqual([{ type: 'delta', content: 'partial' }]);
  });
  it('keeps private reasoning out of the final answer', async () => {
    const updates: unknown[] = [];
    await readCompletionStream(
      stream(event({ choices: [{ delta: { reasoning_content: 'hidden' } }] }) + 'data: [DONE]\n\n'),
      (v) => updates.push(v)
    );
    expect(updates).toEqual([{ type: 'done', usage: undefined }]);
  });
  it('surfaces API errors and malformed events', async () => {
    await expect(
      readCompletionStream(stream(event({ error: { message: 'quota' } })), () => {})
    ).rejects.toThrow('quota');
    await expect(readCompletionStream(stream('data: {bad}\n\n'), () => {})).rejects.toThrow();
  });
});
