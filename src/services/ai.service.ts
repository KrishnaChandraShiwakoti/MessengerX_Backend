import { HttpException } from "../exceptions/http-exception";
import { AI_API_KEY, AI_BASE_URL, AI_MODEL } from "../config/constant";
import { AiChatDTO } from "../dtos/ai.dto";

const SYSTEM_PRIMER =
  "You are the AI Assistant built into MessengerX, a chat app. Be helpful, " +
  "concise, and friendly. Use plain text (no markdown tables).";

export class AiService {
  async chat(dto: AiChatDTO): Promise<{ reply: string }> {
    if (!AI_API_KEY) {
      throw new HttpException(503, "AI assistant is not configured");
    }

    const messages = [
      { role: "system", content: SYSTEM_PRIMER },
      ...dto.messages.map((m) => ({
        role: m.role === "assistant" ? "assistant" : "user",
        content: m.text,
      })),
    ];

    let response: Response;
    try {
      response = await fetch(`${AI_BASE_URL}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${AI_API_KEY}`,
        },
        body: JSON.stringify({
          model: AI_MODEL,
          messages,
          temperature: 0.2,
        }),
      });
    } catch (e) {
      console.error("AI provider request failed", e);
      throw new HttpException(502, "Could not reach the AI assistant");
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error("AI provider API error", response.status, body);
      if (response.status === 401 || response.status === 403) {
        throw new HttpException(503, "AI assistant API key is invalid");
      }
      throw new HttpException(502, "AI assistant is temporarily unavailable");
    }

    const data = await response.json();
    const reply: string = (data?.choices?.[0]?.message?.content ?? "").trim();

    if (!reply) {
      throw new HttpException(502, "AI assistant returned an empty response");
    }

    return { reply };
  }
}
