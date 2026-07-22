import { z } from "zod";

// One turn of the conversation so far, sent by the client on every request -
// the assistant is stateless server-side (no persisted history), so the
// full running transcript is replayed each time.
export const AiMessageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().min(1).max(8000),
});

export const AiChatDTO = z.object({
  messages: z.array(AiMessageSchema).min(1).max(50),
});
export type AiChatDTO = z.infer<typeof AiChatDTO>;
