import { z } from "zod";

import { MessageSchema } from "../types/message.type";

const objectId = () =>
  z.string().regex(/^[0-9a-fA-F]{24}$/, { message: "Invalid id" });

// Server/receipt-managed fields are omitted from the client payload;
// `sender` is derived from the authenticated request later.
export const SendMessageDTO = MessageSchema.omit({
  sender: true,
  deliveredTo: true,
  readBy: true,
  deletedFor: true,
  edited: true,
  editedAt: true,
})
  .refine((data) => !!data.content || !!data.attachment, {
    message: "Message must include text content or an attachment",
    path: ["content"],
  })
  // Call-log messages are written server-side only, from
  // src/sockets/call-signaling.ts directly via MessageRepository.create -
  // never through this client-facing endpoint.
  .refine((data) => data.type !== "call", {
    message: "Call messages cannot be created via this endpoint",
    path: ["type"],
  });
export type SendMessageDTO = z.infer<typeof SendMessageDTO>;

// Batch mark-as-read for a chat (mirrors "opened chat" read receipt flush).
export const MarkAsReadDTO = z.object({
  chatId: objectId(),
  messageIds: z.array(objectId()).min(1),
});
export type MarkAsReadDTO = z.infer<typeof MarkAsReadDTO>;
