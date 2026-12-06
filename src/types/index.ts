export type EndpointPreset = 'national' | 'cdn' | 'custom';
export type Language = 'fa' | 'en';

export interface ApiKeyProfile {
  id: string;
  name: string;
  key: string;
  baseUrl: string;
}

export interface SkillItem {
  id: string;
  name: string;
  nameEn?: string;
  description: string;
  descriptionEn?: string;
  prompt: string;
  builtIn?: boolean;
}

export interface AppSettings {
  apiKey: string;
  baseUrl: string;
  endpointPreset: EndpointPreset;
  selectedModel: string;
  selectedImageModel: string;
  selectedVideoModel: string;
  selectedSttModel: string;
  selectedTtsModel: string;
  selectedEmbeddingModel: string;
  customModels: string[];
  cachedModels: string[];
  favoriteModels: string[];
  systemPrompt: string;
  temperature: number;
  maxTokens: number;
  theme: 'dark' | 'light';
  language: Language;
  streamEnabled: boolean;
  sendOnEnter: boolean;
  memoryEnabled: boolean;
  memoryLimit: number; // 0 = full chat history, >0 = last N previous messages
  profiles: ApiKeyProfile[];
  activeProfileId: string;
  skills: SkillItem[];
  activeSkillIds: string[];
}

export interface Attachment {
  id: string;
  name: string;
  type: 'image' | 'video' | 'audio' | 'text';
  mimeType: string;
  size: number;
  data: string; // base64 data URL for image/video/audio, UTF-8 text content for text/code files
}

export interface GeneratedImage {
  url: string;
  prompt: string;
  model: string;
  size: string;
}

export interface GeneratedVideo {
  url: string;
  prompt: string;
  model: string;
  size: string;
  seconds?: string;
}

export interface GeneratedAudio {
  url: string;
  text: string;
  model: string;
  voice: string;
  format: string;
}

export interface EmbeddingOutput {
  model: string;
  dimensions: number;
  vector: number[];
  totalTokens?: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  createdAt: number;
  model?: string;
  attachments?: Attachment[];
  generatedImages?: GeneratedImage[];
  generatedVideos?: GeneratedVideo[];
  generatedAudios?: GeneratedAudio[];
  embeddingResult?: EmbeddingOutput;
  error?: string;
  isStreaming?: boolean;
  progressText?: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
}

export interface ChatSession {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  deletedAt?: number;
  pinned?: boolean;
  model: string;
  systemPrompt?: string;
  activeSkillIds?: string[];
  messages: ChatMessage[];
}

export type ModelProvider =
  | 'OpenAI'
  | 'Anthropic'
  | 'Google'
  | 'DeepSeek'
  | 'xAI'
  | 'Image'
  | 'Video'
  | 'STT'
  | 'TTS'
  | 'Embedding'
  | 'Other';

export interface ModelOption {
  id: string;
  label: string;
  provider: ModelProvider;
  description?: string;
  isImageModel?: boolean;
  isVideoModel?: boolean;
  isSttModel?: boolean;
  isTtsModel?: boolean;
  isEmbeddingModel?: boolean;
  supportsVision?: boolean;
  isReasoning?: boolean;
  isCustom?: boolean;
}

export interface ConnectionTestResult {
  ok: boolean;
  latencyMs: number;
  status?: number;
  modelsCount?: number;
  availableModels?: string[];
  error?: string;
}

export interface StreamEventPayload {
  streamId: string;
  type: 'delta' | 'done' | 'error';
  content?: string;
  error?: string;
  usage?: {
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
  };
}
