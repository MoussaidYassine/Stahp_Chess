import { Router } from 'express';
import OpenAI from 'openai';
import { SYSTEM_PROMPT } from '../agent/prompts';

const router = Router();

function getOpenAI(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) throw new Error('OPENAI_API_KEY is not set');
  return new OpenAI({ apiKey });
}

router.post('/chat', async (req, res) => {
  const { messages } = req.body as {
    messages: Array<{ role: 'user' | 'assistant'; content: string }>;
  };

  if (!messages?.length) {
    return res.status(400).json({ error: 'messages array is required' });
  }

  try {
    const response = await getOpenAI().chat.completions.create({
      model: 'gpt-4o',
      max_tokens: 4096,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        ...messages,
      ],
    });

    const raw = stripMarkdownFences(response.choices[0]?.message?.content ?? '');
    res.json({ raw });
  } catch (err) {
    console.error('OpenAI API error:', err);
    res.status(500).json({ error: 'Agent request failed' });
  }
});

function stripMarkdownFences(text: string): string {
  return text.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
}

export default router;
