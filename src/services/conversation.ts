import type { ChatMessage, SkillItem } from '../types';
import { modelSupportsVision } from '../constants/models';

export function createId(prefix = 'id'): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function buildEffectiveSystemPrompt(
  baseSystemPrompt: string,
  skills: SkillItem[],
  activeSkillIds: string[]
): string {
  const parts: string[] = [];
  if (baseSystemPrompt.trim()) {
    parts.push(baseSystemPrompt.trim());
  }

  const activeSkills = skills.filter((s) => activeSkillIds.includes(s.id));
  if (activeSkills.length > 0) {
    const skillInstructions = activeSkills
      .map((s) => `[Skill: ${s.name}]\n${s.prompt.trim()}`)
      .join('\n\n');
    parts.push(skillInstructions);
  }

  return parts.join('\n\n');
}

export function buildApiMessages(
  messages: ChatMessage[],
  systemPrompt: string,
  targetModelId: string
): Array<{ role: string; content: unknown }> {
  const result: Array<{ role: string; content: unknown }> = [];
  if (systemPrompt.trim()) {
    result.push({ role: 'system', content: systemPrompt.trim() });
  }

  const canVision = modelSupportsVision(targetModelId);

  for (const msg of messages) {
    if (msg.role === 'system' || msg.error) continue;
    if (msg.role === 'assistant') {
      if (msg.content) {
        result.push({ role: 'assistant', content: msg.content });
      }
      continue;
    }

    const textAttachments = (msg.attachments || []).filter((a) => a.type === 'text');
    const imageAttachments = (msg.attachments || []).filter((a) => a.type === 'image');

    let combinedText = msg.content;
    if (textAttachments.length > 0) {
      const filesText = textAttachments
        .map((f) => `\n\n--- Attached File: ${f.name} ---\n\`\`\`\n${f.data}\n\`\`\``)
        .join('');
      combinedText = `${combinedText}${filesText}`.trim();
    }

    if (imageAttachments.length > 0 && canVision) {
      const parts: Array<Record<string, unknown>> = [];
      if (combinedText) {
        parts.push({ type: 'text', text: combinedText });
      }
      for (const img of imageAttachments) {
        parts.push({
          type: 'image_url',
          image_url: { url: img.data }
        });
      }
      result.push({ role: 'user', content: parts });
    } else {
      if (imageAttachments.length > 0 && !canVision) {
        const names = imageAttachments.map((i) => i.name).join(', ');
        combinedText = `${combinedText}\n[Attached image(s) from earlier turn: ${names}]`.trim();
      }
      result.push({ role: 'user', content: combinedText });
    }
  }

  return result;
}
