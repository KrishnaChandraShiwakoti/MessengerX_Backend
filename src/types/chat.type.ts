import { z } from "zod";

const objectId = () =>
  z.string().regex(/^[0-9a-fA-F]{24}$/, { message: "Invalid id" });

export const ChatSchema = z.object({
  type: z.enum(["direct", "group"]),
  members: z.array(objectId()).min(2, {
    message: "A chat must have at least 2 members",
  }),
  // group-only fields (optional so direct chats also fit this schema)
  name: z.string().optional(),
  groupIcon: z.string().optional(),
  description: z.string().optional(),
  admins: z.array(objectId()).default([]),
  createdBy: objectId(),
});

export type ChatType = z.infer<typeof ChatSchema>;
