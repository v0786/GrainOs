import { AIConfig } from "./types";

export function getAIConfig(): AIConfig {
  return {
    nvidiaApiKey: process.env.NVIDIA_API_KEY || "",
    nvidiaBaseUrl: process.env.NVIDIA_BASE_URL || "https://integrate.api.nvidia.com/v1",
    modelFast: process.env.NVIDIA_MODEL_FAST || "meta/llama-3.1-8b-instruct",
    modelSmart: process.env.NVIDIA_MODEL_SMART || "meta/llama-3.1-70b-instruct",
    embeddingModel: process.env.NVIDIA_EMBEDDING_MODEL || "nvidia/nv-embedqa-e5-v5",
    maxTokens: Number(process.env.AI_MAX_TOKENS || 800),
    temperature: Number(process.env.AI_TEMPERATURE || 0.2),
  };
}

export function assertAIConfigured(): void {
  const cfg = getAIConfig();
  if (!cfg.nvidiaApiKey) {
    throw new Error("NVIDIA_API_KEY is not set");
  }
}
