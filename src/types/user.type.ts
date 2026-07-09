import { email, z } from "zod";

export const UserSchema = z.object({
  fullName: z.string(),
  phoneNumber: z.string().regex(/^\d{10}$/),
  email: z.email(),
  password: z
    .string()
    .min(4, { message: "password must be more than 4 letters" }),
  profilePicture: z.string().optional(),
  status: z.enum(["online", "offline"]).default("online"),
  lastSeen: z.date().default(new Date()),
  role: z.enum(["user", "admin"]).default("user"),
  publicKey: z.string().optional(), // E2EE identity public key (X25519); private key never sent to server
});

export type UserType = z.infer<typeof UserSchema>;
