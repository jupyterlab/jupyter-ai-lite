/*
 * Copyright (c) Jupyter Development Team.
 * Distributed under the terms of the Modified BSD License.
 */

import { createAnthropic } from '@ai-sdk/anthropic';
import { createGoogleGenerativeAI } from '@ai-sdk/google';
import { createMistral } from '@ai-sdk/mistral';
import { createOpenAI } from '@ai-sdk/openai';
import { createOpenAICompatible } from '@ai-sdk/openai-compatible';
import { getAppAttribution } from '@jupyter-ai/agent-lite';

import type { IProviderInfo } from '../tokens';
import { BUILT_IN_PROVIDER_MODEL_INFO } from './generated-model-info';
import type { IModelOptions } from './models';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1';

/**
 * Anthropic provider
 */
export const anthropicProvider: IProviderInfo = {
  id: 'anthropic',
  name: 'Anthropic Claude',
  apiKeyRequirement: 'required',
  defaultModels: [
    'claude-opus-5-5',
    'claude-sonnet-5-5',
    'claude-haiku-5-5',
    'claude-fable-5-2',
    'claude-fable-5-1',
    'claude-fable-5',
    'claude-opus-5',
    'claude-sonnet-5',
    'claude-opus-4-8',
    'claude-opus-4-7',
    'claude-opus-4-6',
    'claude-sonnet-4-6',
    'claude-haiku-4-5'
  ],
  modelInfo: BUILT_IN_PROVIDER_MODEL_INFO.anthropic,
  supportsBaseURL: true,
  supportsHeaders: true,
  providerToolCapabilities: {
    webSearch: { implementation: 'anthropic' },
    webFetch: { implementation: 'anthropic' }
  },
  cacheProviderOptions: {
    anthropic: { cacheControl: { type: 'ephemeral' } }
  },
  factory: (options: IModelOptions) => {
    if (!options.apiKey) {
      throw new Error('API key required for Anthropic');
    }
    const anthropic = createAnthropic({
      apiKey: options.apiKey,
      headers: {
        'anthropic-dangerous-direct-browser-access': 'true',
        ...options.headers
      },
      ...(options.baseURL && { baseURL: options.baseURL })
    });
    const modelName = options.model ?? '';
    return anthropic(modelName);
  }
};

/**
 * Google Generative AI provider
 */
export const googleProvider: IProviderInfo = {
  id: 'google',
  name: 'Google Generative AI',
  apiKeyRequirement: 'required',
  defaultModels: [
    'gemini-4-hydrogen',
    'gemini-4-carbon',
    'gemini-4-neon',
    'gemini-4-argon',
    'gemini-3.8-flash',
    'gemini-3.6-flash',
    'gemini-3.5-flash-lite',
    'gemini-3.1-pro-preview',
    'gemini-3.1-pro-preview-customtools',
    'gemini-3-flash-preview',
    'gemini-pro-latest',
    'gemini-flash-latest',
    'gemini-flash-lite-latest'
  ],
  modelInfo: BUILT_IN_PROVIDER_MODEL_INFO.google,
  supportsBaseURL: true,
  factory: (options: IModelOptions) => {
    if (!options.apiKey) {
      throw new Error('API key required for Google Generative AI');
    }
    const google = createGoogleGenerativeAI({
      apiKey: options.apiKey,
      ...(options.baseURL && { baseURL: options.baseURL })
    });
    const modelName = options.model || 'gemini-4-hydrogen';
    return google(modelName);
  }
};

/**
 * Mistral provider
 */
export const mistralProvider: IProviderInfo = {
  id: 'mistral',
  name: 'Mistral AI',
  apiKeyRequirement: 'required',
  defaultModels: [
    'mistral-large-latest',
    'mistral-small-latest',
    'ministral-14b-latest',
    'ministral-8b-latest',
    'ministral-3b-latest'
  ],
  modelInfo: BUILT_IN_PROVIDER_MODEL_INFO.mistral,
  supportsBaseURL: true,
  factory: (options: IModelOptions) => {
    if (!options.apiKey) {
      throw new Error('API key required for Mistral');
    }
    const mistral = createMistral({
      apiKey: options.apiKey,
      ...(options.baseURL && { baseURL: options.baseURL })
    });
    const modelName = options.model || 'mistral-large-latest';
    return mistral(modelName);
  }
};

/**
 * OpenAI provider
 */
export const openaiProvider: IProviderInfo = {
  id: 'openai',
  name: 'OpenAI',
  apiKeyRequirement: 'required',
  defaultModels: [
    'gpt-6.2-sol',
    'gpt-6.2-astra',
    'gpt-6.1-terra',
    'gpt-6-luna',
    'gpt-6.1-sol',
    'gpt-6-sol',
    'gpt-6-astra',
    'gpt-5.6',
    'gpt-5.6-sol',
    'gpt-5.6-terra',
    'gpt-5.6-luna',
    'gpt-5.5',
    'gpt-5.4',
    'gpt-5.4-mini'
  ],
  modelInfo: BUILT_IN_PROVIDER_MODEL_INFO.openai,
  supportsBaseURL: true,
  supportsHeaders: true,
  providerToolCapabilities: {
    webSearch: { implementation: 'openai' }
  },
  factory: (options: IModelOptions) => {
    if (!options.apiKey) {
      throw new Error('API key required for OpenAI');
    }
    const openai = createOpenAI({
      apiKey: options.apiKey,
      ...(options.baseURL && { baseURL: options.baseURL }),
      ...(options.headers && { headers: options.headers })
    });
    const modelName = options.model || 'gpt-6.2-sol';
    return openai(modelName);
  }
};

/**
 * OpenRouter provider
 */
export const openrouterProvider: IProviderInfo = {
  id: 'openrouter',
  name: 'OpenRouter',
  apiKeyRequirement: 'required',
  defaultModels: [],
  /**
   * Models with tool support, the most used first. The `:batch` variants
   * are left out because only the OpenRouter Batch API serves them.
   */
  fetchModels: async () => {
    const response = await fetch(
      `${OPENROUTER_API_URL}/models?supported_parameters=tools&sort=top-weekly`
    );
    if (!response.ok) {
      throw new Error(`Failed to fetch the models: HTTP ${response.status}`);
    }
    const { data } = (await response.json()) as { data: { id: string }[] };
    return data.map(model => model.id).filter(id => !id.endsWith(':batch'));
  },
  supportsHeaders: true,
  supportsToolCalling: true,
  description: 'Access models from many providers with one account',
  factory: (options: IModelOptions) => {
    if (!options.apiKey) {
      throw new Error('API key required for OpenRouter');
    }
    const { name, url } = getAppAttribution();
    const openrouter = createOpenAICompatible({
      name: 'openrouter',
      apiKey: options.apiKey,
      baseURL: OPENROUTER_API_URL,
      headers: {
        ...(url && { 'HTTP-Referer': url }),
        ...(name && { 'X-OpenRouter-Title': name }),
        ...options.headers
      }
    });
    return openrouter(options.model ?? '');
  }
};

/**
 * Generic OpenAI-compatible provider
 */
export const genericProvider: IProviderInfo = {
  id: 'generic',
  name: 'Generic (OpenAI-compatible)',
  apiKeyRequirement: 'optional',
  defaultModels: [],
  supportsBaseURL: true,
  supportsHeaders: true,
  supportsToolCalling: true,
  description: 'Uses /chat/completions endpoint',
  baseUrls: [
    {
      url: 'http://localhost:4000',
      description: 'Default for local LiteLLM server'
    },
    {
      url: 'http://localhost:11434/v1',
      description: 'Default for local Ollama server'
    }
  ],
  factory: (options: IModelOptions) => {
    const openaiCompatible = createOpenAICompatible({
      name: options.provider,
      apiKey: options.apiKey || 'dummy',
      baseURL: options.baseURL ?? '',
      ...(options.headers && { headers: options.headers })
    });
    const modelName = options.model || 'gpt-4o';
    return openaiCompatible(modelName);
  }
};
