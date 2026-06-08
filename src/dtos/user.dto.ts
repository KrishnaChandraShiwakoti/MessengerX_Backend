import { UserSchema } from "../types/user.type";
import { z } from "zod";

export const CreateUserDto = UserSchema.pick({
  fullName: true,
  bio: true,
  phoneNumber: true,
});

export type CreateUserDto = z.infer<typeof CreateUserDto>;
