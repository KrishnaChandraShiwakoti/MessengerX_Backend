import { z } from "zod";

export const CheckNumberDTO = z.object({
  phoneNumber: z.string().min(8),
});

export type CheckNumberDTOType = z.infer<typeof CheckNumberDTO>;

export const VerifyOtpDTO = z.object({
  phoneNumber: z.string().min(8),
  otp: z.string().length(6),
});

export type VerifyOtpDTOType = z.infer<typeof VerifyOtpDTO>;

export const RegisterDTO = z.object({
  phoneNumber: z.string().min(8),

  fullName: z.string().min(3).max(50),

  bio: z.string().max(150).optional(),
});

export type RegisterDTOType = z.infer<typeof RegisterDTO>;
