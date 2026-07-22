import { z } from "zod";

const objectId = () =>
  z.string().regex(/^[0-9a-fA-F]{24}$/, { message: "Invalid id" });

// Reusable shape: any ciphertext produced with the message's per-message
// symmetric key needs its own nonce (text content and file attachment
// each get one, since both are encrypted under the same key).
export const EncryptedPayloadSchema = z.object({
  ciphertext: z.string(),
  nonce: z.string(),
});
export type EncryptedPayloadType = z.infer<typeof EncryptedPayloadSchema>;

// One entry per chat member (including sender) who can decrypt the
// message: the per-message symmetric key, asymmetrically wrapped with
// that member's public key.
export const MessageKeySchema = z.object({
  userId: objectId(),
  encryptedKey: z.string(),
  nonce: z.string(),
});
export type MessageKeyType = z.infer<typeof MessageKeySchema>;

// Encrypted file attachment metadata. File bytes are uploaded
// pre-encrypted by the client; server never sees plaintext.
export const AttachmentSchema = z.object({
  url: z.string(),
  mimeType: z.string(),
  size: z.number(),
  fileNonce: z.string(),
  fileName: z.string().optional(),
});
export type AttachmentType = z.infer<typeof AttachmentSchema>;

// Per-user delivery/read receipt entry.
export const ReceiptSchema = z.object({
  userId: objectId(),
  at: z.date(),
});
export type ReceiptType = z.infer<typeof ReceiptSchema>;

// A "call" message has no encrypted content - it's a server-written log
// entry (see src/sockets/call-signaling.ts) recording how a 1:1 call
// ended, rendered inline in the chat thread like a normal message.
export const CallLogSchema = z.object({
  callType: z.enum(["audio", "video"]),
  status: z.enum([
    "ringing",
    "completed",
    "missed",
    "declined",
    "cancelled",
    "no_answer",
  ]),
  durationSec: z.number().optional(),
});
export type CallLogType = z.infer<typeof CallLogSchema>;

export const MessageSchema = z.object({
  chatId: objectId(),
  sender: objectId(),
  type: z
    .enum(["text", "image", "video", "audio", "file", "call"])
    .default("text"),
  content: EncryptedPayloadSchema.optional(),
  attachment: AttachmentSchema.optional(),
  call: CallLogSchema.optional(),
  // Identifies the encryption scheme used for `content`/`keys` so a future
  // protocol change can be told apart from messages encrypted under this
  // one (nacl.box for key-wrap + nacl.secretbox for content, both 24-byte
  // nonces - see messenger_x/lib/crypto/e2ee.ts and the Dart port in
  // messenger_x_flutter/lib/core/services/crypto/crypto_service.dart).
  algo: z.string().default("box.v1"),
  keys: z.array(MessageKeySchema).min(1, {
    message: "At least one wrapped key is required to decrypt the message",
  }),
  replyTo: objectId().optional(),
  deliveredTo: z.array(ReceiptSchema).default([]),
  readBy: z.array(ReceiptSchema).default([]),
  deletedFor: z.array(objectId()).default([]),
  edited: z.boolean().default(false),
  editedAt: z.date().optional(),
});

export type MessageType = z.infer<typeof MessageSchema>;
