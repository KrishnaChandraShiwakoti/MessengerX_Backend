import { HttpException } from "../exceptions/http-exception";
import { GEMINI_API_KEY, GEMINI_MODEL } from "../config/constant";
import { AiChatDTO } from "../dtos/ai.dto";

const GEMINI_ENDPOINT = (model: string) =>
  `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;

// A short persona primer prepended as the first "user" turn (Gemini's
// generateContent has no dedicated system-role slot in this API version) so
// replies read as this app's assistant rather than a generic chatbot.
const SYSTEM_PRIMER =
  "You are the AI Assistant built into MessengerX, a chat app. Be helpful, " +
  "concise, and friendly. Use plain text (no markdown tables).";

export class AiService {
  async chat(dto: AiChatDTO): Promise<{ reply: string }> {
    if (!GEMINI_API_KEY) {
      throw new HttpException(503, "AI assistant is not configured");
    }

    const contents = [
      { role: "user", parts: [{ text: SYSTEM_PRIMER }] },
      { role: "model", parts: [{ text: "Understood." }] },
      ...dto.messages.map((m) => ({
        role: m.role === "assistant" ? "model" : "user",
        parts: [{ text: m.text }],
      })),
    ];

    let response: Response;
    try {
      response = await fetch(
        `${GEMINI_ENDPOINT(GEMINI_MODEL)}?key=${GEMINI_API_KEY}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ contents }),
        },
      );
    } catch (e) {
      console.error("Gemini request failed", e);
      throw new HttpException(502, "Could not reach the AI assistant");
    }

    if (!response.ok) {
      const body = await response.text().catch(() => "");
      console.error("Gemini API error", response.status, body);
      if (response.status === 401 || response.status === 403) {
        throw new HttpException(503, "AI assistant API key is invalid");
      }
      throw new HttpException(502, "AI assistant is temporarily unavailable");
    }

    const data = await response.json();
    const reply: string = (data?.candidates?.[0]?.content?.parts ?? [])
      .map((p: { text?: string }) => p.text ?? "")
      .join("")
      .trim();

    if (!reply) {
      throw new HttpException(502, "AI assistant returned an empty response");
    }

    return { reply };
  }
}
