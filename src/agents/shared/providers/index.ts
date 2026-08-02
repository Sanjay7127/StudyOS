/**
 * AI Providers Module
 * Export all provider classes and utilities
 */

export { BaseAIProvider, type IAIProvider } from "./base";
export { OpenAIProvider } from "./openai";
export { AnthropicProvider } from "./anthropic";
export { GeminiProvider } from "./gemini";
export { OllamaProvider } from "./ollama";

export {
  createProvider,
  createProviderWithModel,
  getDefaultProvider,
  getDefaultModel,
  getAvailableProviders,
  registerProviderForAgent,
  getProviderForAgent,
  clearProviderRegistry,
  isValidProvider,
  DEFAULT_MODELS,
} from "./factory";
