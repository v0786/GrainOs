export type Role = "system" | "user" | "assistant" | "tool";

export interface ChatMessage {
  role: Role;
  content: string;
  name?: string;
  tool_call_id?: string;
}

export interface ToolDefinition {
  name: string;
  description: string;
  parameters: Record<string, unknown>; // JSON schema
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: Record<string, unknown>;
}

export interface ToolResult {
  tool_call_id: string;
  name: string;
  content: string;
}

export interface AIRequest {
  orgId: string;
  actorId?: string;
  actorRole: "owner" | "operations" | "procurement" | "delivery" | "finance" | "support" | "regional_manager" | "customer" | "system";
  channel: "whatsapp" | "dashboard" | "api";
  contactPhone?: string;
  familyId?: string;
  messages: ChatMessage[];
  metadata?: Record<string, unknown>;
}

export interface AIResponse {
  reply: string;
  model: string;
  route: string;
  cached: boolean;
  toolCalls: ToolCall[];
  usage?: { promptTokens?: number; completionTokens?: number; totalTokens?: number };
  traceId: string;
  blocked?: boolean;
  blockReason?: string;
}

export interface AIConfig {
  nvidiaApiKey: string;
  nvidiaBaseUrl: string;
  modelFast: string;
  modelSmart: string;
  embeddingModel: string;
  maxTokens: number;
  temperature: number;
}

export interface RetrievedChunk {
  source: string;
  content: string;
  score: number;
  metadata?: Record<string, unknown>;
}
