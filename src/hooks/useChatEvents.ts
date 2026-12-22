import { useEffect, type Dispatch, type SetStateAction, type MutableRefObject } from 'react';
import type { ChatSession, StreamEventPayload } from '../types';
import { desktopBridge } from '../services/bridge';
export interface ActiveRequest {
  streamId: string;
  chatId: string;
  messageId: string;
}
export function useChatEvents(
  setChats: Dispatch<SetStateAction<ChatSession[]>>,
  setActiveStream: Dispatch<SetStateAction<ActiveRequest | null>>,
  setConnectionOk: Dispatch<SetStateAction<boolean | null>>,
  chatsRef: MutableRefObject<ChatSession[]>,
  loadedRef: MutableRefObject<boolean>,
  setStorageError: Dispatch<SetStateAction<string | null>>
) {
  // Stream event listener
  useEffect(() => {
    const unsubscribe = desktopBridge.onChatStreamEvent((payload: StreamEventPayload) => {
      setChats((prev) =>
        prev.map((chat) => {
          const hasTarget = chat.messages.some((m) => m.id === payload.streamId);
          if (!hasTarget) return chat;

          return {
            ...chat,
            updatedAt: Date.now(),
            messages: chat.messages.map((msg) => {
              if (msg.id !== payload.streamId) return msg;
              if (payload.type === 'delta') {
                return {
                  ...msg,
                  content: msg.content + (payload.content || '')
                };
              }
              if (payload.type === 'done') {
                return {
                  ...msg,
                  isStreaming: false,
                  usage: payload.usage || msg.usage
                };
              }
              if (payload.type === 'error') {
                return {
                  ...msg,
                  isStreaming: false,
                  error: payload.error || 'Error communicating with model'
                };
              }
              return msg;
            })
          };
        })
      );

      if (payload.type === 'done' || payload.type === 'error') {
        setActiveStream((current) => (current?.streamId === payload.streamId ? null : current));
        setConnectionOk(payload.type === 'done');
        // Immediate save when turn finishes
        setTimeout(() => {
          if (loadedRef.current)
            void desktopBridge.saveChats(chatsRef.current).catch(() => setStorageError('save'));
        }, 20);
      }
    });

    return unsubscribe;
  }, []);

  // Video progress event listener
  useEffect(() => {
    const unsubscribe = desktopBridge.onVideoProgress(({ streamId, progressText }) => {
      setChats((prev) =>
        prev.map((chat) => {
          if (!chat.messages.some((m) => m.id === streamId)) return chat;
          return {
            ...chat,
            messages: chat.messages.map((m) => (m.id === streamId ? { ...m, progressText } : m))
          };
        })
      );
    });
    return unsubscribe;
  }, []);
}
