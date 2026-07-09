import { z } from "zod";

import { ChatSchema } from "../types/chat.type";

const objectId = () =>
  z.string().regex(/^[0-9a-fA-F]{24}$/, { message: "Invalid id" });

// Client supplies only the other participant's id; `type`/`members`/
// `createdBy` are derived server-side from the authenticated request.
export const CreateDirectChatDTO = z.object({
  memberId: objectId(),
});
export type CreateDirectChatDTO = z.infer<typeof CreateDirectChatDTO>;

// `name` is required for groups (unlike ChatSchema, where it's optional
// to also fit direct chats), so it's re-declared via .extend().
export const CreateGroupChatDTO = ChatSchema.pick({
  groupIcon: true,
  description: true,
}).extend({
  name: z.string().min(1, { message: "Group name is required" }),
  members: z.array(objectId()).min(1, {
    message: "A group must have at least 1 other member",
  }),
});
export type CreateGroupChatDTO = z.infer<typeof CreateGroupChatDTO>;

export const UpdateGroupChatDTO = ChatSchema.pick({
  name: true,
  groupIcon: true,
  description: true,
}).partial();
export type UpdateGroupChatDTO = z.infer<typeof UpdateGroupChatDTO>;

export const AddGroupMembersDTO = z.object({
  members: z.array(objectId()).min(1),
});
export type AddGroupMembersDTO = z.infer<typeof AddGroupMembersDTO>;

export const RemoveGroupMemberDTO = z.object({
  memberId: objectId(),
});
export type RemoveGroupMemberDTO = z.infer<typeof RemoveGroupMemberDTO>;
