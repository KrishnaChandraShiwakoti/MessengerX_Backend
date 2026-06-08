import { z } from "zod";

export const OtpSchema = z.object({
  phoneNumber: z.string().regex(/^\d{10}/),
  otp: z.string().regex(/^\d{6}/),
  createdAt: z.date(),
  expiresAt: z.date(),
});

export type OtpType = z.infer<typeof OtpSchema>;
