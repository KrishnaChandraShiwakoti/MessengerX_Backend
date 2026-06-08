import { z } from "zod";

export const UserSchema = z.object({
  fullName: z.string(),
  phoneNumber: z.string().regex(/^\d{10}/),
  bio: z.string,
  profilePicture: z.string,
  status: z.enum(["online", "offline"]).default("online"),
  lastSeen: z.date().default(new Date()),
});

export type UserType = z.infer<typeof UserSchema>;
