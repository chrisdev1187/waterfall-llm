# Waterfall LLM Orchestrator

A lightweight, failover-based LLM request orchestrator. It sequentially attempts requests across multiple AI providers, automatically skipping those that fail or are rate-limited, until the first success.

## Features
- **Provider Failover**: Automatically switch to the next provider on failure.
- **Dynamic Ordering**: Prioritize providers based on the requested model.
- **OpenAI Compatible**: Works with any API that follows the OpenAI Chat Completions standard.

## Installation
```bash
npm install waterfall-llm
```

## Usage
```typescript
import { WaterfallOrchestrator, Provider } from 'waterfall-llm';

const providers: Provider[] = [
  {
    name: 'groq',
    key: process.env.GROQ_API_KEY,
    url: 'https://api.groq.com/openai/v1/chat/completions',
    model: () => 'llama-3.3-70b-versatile',
  },
  // Add other providers...
];

const orchestrator = new WaterfallOrchestrator(providers);

const result = await orchestrator.tryProviders(
  [{ role: 'user', content: 'Hello!' }],
  'You are a helpful assistant.',
  1000,
  'groq/llama-3.3-70b-versatile'
);

console.log(result.text);
```
