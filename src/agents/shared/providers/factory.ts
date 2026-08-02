/**
 * AI Provider Factory
 * Creates AI providers based on configuration or environment variables
 */

import type { AIProvider, AIProviderConfig } from "../types";
import type { IAIProvider } from "./base";
import { OpenAIProvider } from "./openai";
import { AnthropicProvider } from "./anthropic";
import { GeminiProvider } from "./gemini";
import { OllamaProvider } from "./ollama";

/**
 * Default models for each provider
 */
export const DEFAULT_MODELS: Record<AIProvider, string> = {
  openai: "gpt-4o",
  anthropic: "claude-sonnet-4-20250514",
  gemini: "gemini-1.5-pro",
  ollama: "llama3.2",
};

/**
 * Get the default AI provider from environment variables
 */
export function getDefaultProvider(): AIProvider {
  const provider = process.env.AI_PROVIDER as AIProvider | undefined;
  if (provider && isValidProvider(provider)) {
    return provider;
  }

  // Check which API keys are available
  if (process.env.OPENAI_API_KEY) return "openai";
  if (process.env.ANTHROPIC_API_KEY) return "anthropic";
  if (process.env.GOOGLE_AI_API_KEY) return "gemini";
  if (process.env.OLLAMA_BASE_URL) return "ollama";

  // Default to OpenAI
  return "openai";
}

/**
 * Get the default model for a provider
 */
export function getDefaultModel(provider: AIProvider): string {
  const envModel = process.env.AI_MODEL;
  if (envModel) return envModel;
  return DEFAULT_MODELS[provider];
}

/**
 * Check if a provider string is valid
 */
export function isValidProvider(provider: string): provider is AIProvider {
  return ["openai", "anthropic", "gemini", "ollama"].includes(provider);
}

/**
 * Create an AI provider instance
 */
export function createProvider(config?: Partial<AIProviderConfig>): IAIProvider {
  const provider = config?.provider || getDefaultProvider();
  const model = config?.model || getDefaultModel(provider);

  const fullConfig: AIProviderConfig = {
    provider,
    model,
    apiKey: config?.apiKey,
    baseUrl: config?.baseUrl,
    temperature: config?.temperature ?? 0.7,
    maxTokens: config?.maxTokens ?? 4096,
  };

  switch (provider) {
    case "openai":
      return new OpenAIProvider(fullConfig);
    case "anthropic":
      return new AnthropicProvider(fullConfig);
    case "gemini":
      return new GeminiProvider(fullConfig);
    case "ollama":
      return new OllamaProvider(fullConfig);
    default:
      throw new Error(`Unknown AI provider: ${provider}`);
  }
}

/**
 * Create a provider with a specific model
 */
export function createProviderWithModel(
  provider: AIProvider,
  model: string
): IAIProvider {
  return createProvider({ provider, model });
}

/**
 * Get all available providers based on configured API keys
 */
export async function getAvailableProviders(): Promise<AIProvider[]> {
  const providers: AIProvider[] = [];

  // Check OpenAI
  if (process.env.OPENAI_API_KEY) {
    const provider = createProvider({ provider: "openai" });
    if (await provider.isAvailable()) {
      providers.push("openai");
    }
  }

  // Check Anthropic
  if (process.env.ANTHROPIC_API_KEY) {
    const provider = createProvider({ provider: "anthropic" });
    if (await provider.isAvailable()) {
      providers.push("anthropic");
    }
  }

  // Check Gemini
  if (process.env.GOOGLE_AI_API_KEY) {
    const provider = createProvider({ provider: "gemini" });
    if (await provider.isAvailable()) {
      providers.push("gemini");
    }
  }

  // Check Ollama
  const ollamaProvider = createProvider({ provider: "ollama" });
  if (await ollamaProvider.isAvailable()) {
    providers.push("ollama");
  }

  return providers;
}

/**
 * Provider registry for agent-specific provider overrides
 */
const providerRegistry = new Map<string, IAIProvider>();

/**
 * Register a provider for a specific agent type
 */
export function registerProviderForAgent(
  agentType: string,
  provider: IAIProvider
): void {
  providerRegistry.set(agentType, provider);
}

/**
 * Get the provider for a specific agent type
 */
export function getProviderForAgent(agentType: string): IAIProvider {
  const registered = providerRegistry.get(agentType);
  if (registered) return registered;
  return createProvider();
}

/**
 * Clear all registered providers
 */
export function clearProviderRegistry(): void {
  providerRegistry.clear();
}
