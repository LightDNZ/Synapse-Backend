import { env } from '../../config/env';

export interface OllamaMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface OllamaChatRequest {
  model?: string;
  messages: OllamaMessage[];
  temperature?: number;
  stream?: boolean;
}

export interface OllamaChatResponse {
  message?: {
    role: string;
    content: string;
  };
  response?: string;
}

// export class OllamaService {
//   async chat(request: OllamaChatRequest): Promise<string> {
//     const response = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
//       method: 'POST',
//       headers: {
//         'Content-Type': 'application/json'
//       },
//       body: JSON.stringify({
//         model: request.model ?? env.OLLAMA_MODEL,
//         messages: request.messages,
//         temperature: request.temperature ?? 0.2,
//         stream: request.stream ?? false
//       })
//     });

//     if (!response.ok) {
//       throw new Error(`Ollama request failed with status ${response.status}`);
//     }

//     const payload = (await response.json()) as OllamaChatResponse;
//     return payload.message?.content ?? payload.response ?? '';
//   }
// }
export class OllamaService {
  async chat(request: OllamaChatRequest): Promise<string> {
    try {
      const response = await fetch(`${env.OLLAMA_BASE_URL}/api/chat`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          model: request.model ?? env.OLLAMA_MODEL,
          messages: request.messages,
          temperature: request.temperature ?? 0.2,
          stream: false
        })
      });

      if (!response.ok) {
        const body = await response.text();
        throw new Error(`Ollama HTTP ${response.status}: ${body}`);
      }

      const payload = (await response.json()) as OllamaChatResponse;
      return payload.message?.content ?? payload.response ?? '';
    } catch (err) {
      console.error("Erro ao chamar o Ollama:", err);
      throw err;
    }
  }
}