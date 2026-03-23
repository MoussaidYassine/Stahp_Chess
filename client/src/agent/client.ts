import type { CustomPieceDefinition } from 'chess-powers-shared';

export interface AgentMessage {
  role: 'user' | 'assistant';
  content: string;
}

export type AgentResponse =
  | { type: 'clarification'; question: string }
  | { type: 'lobby'; lobbyName: string; pieces: CustomPieceDefinition[] }
  | { type: 'error'; message: string };

// All Claude API calls go through the server to keep the API key server-side
export async function sendAgentMessage(
  messages: AgentMessage[]
): Promise<AgentResponse> {
  const res = await fetch('/api/agent/chat', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
  });

  if (!res.ok) {
    return { type: 'error', message: `Server error: ${res.statusText}` };
  }

  const data = await res.json() as { raw: string };

  try {
    const parsed = JSON.parse(data.raw) as Record<string, unknown>;

    if ('clarification' in parsed) {
      return { type: 'clarification', question: parsed.clarification as string };
    }

    if ('lobbyName' in parsed && 'pieces' in parsed) {
      return {
        type: 'lobby',
        lobbyName: parsed.lobbyName as string,
        pieces: parsed.pieces as CustomPieceDefinition[],
      };
    }

    return { type: 'error', message: 'Unexpected response format from agent' };
  } catch {
    return { type: 'error', message: 'Failed to parse agent response' };
  }
}
