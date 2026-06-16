import { UserRepository } from "../repositories/user.repository";
import { CreateUserDTO, LoginUserDTO } from "../dtos/auth.dto";
import { HttpException } from "../exceptions/http-exception";
import bycrypt from "bcryptjs"; // to hash password

//jwt for token generation
import jwt from "jsonwebtoken";
import { SECRET_KEY } from "../config/constant";

const userRepository = new UserRepository();

export class UserService {
  async createUser(userData: CreateUserDTO) {
    // Check if phone number or email already exists
    const existingUserByNumber = await userRepository.findByNumber(
      userData.phoneNumber as string,
    );
    if (existingUserByNumber) {
      throw new HttpException(400, "Phone number already exists");
    }
    const existingUserByEmail = await userRepository.findByEmail(
      userData.email as string,
    );
    if (existingUserByEmail) {
      throw new HttpException(400, "Email already exists");
    }
    //Hash password before saving

    // Hash the password before saving
    const hashedPassword = await bycrypt.hash(userData.password, 10);
    const userToCreate = {
      ...userData,
      password: hashedPassword,
    };
    const createdUser = await userRepository.create(userToCreate as any);
    return createdUser;
  }

  async loginUser(loginData: LoginUserDTO) {
    const user = await userRepository.findByEmail(loginData.email as string);
    if (!user) {
      throw new HttpException(400, "Invalid email or password");
    }

    const isPasswordValid = await bycrypt.compare(
      loginData.password,
      user.password,
    );
    if (!isPasswordValid) {
      throw new HttpException(400, "Invalid email or password");
    }
    const token = jwt.sign(
      { id: user._id, email: user.email, number: user.phoneNumber },
      SECRET_KEY,
      { expiresIn: "30d" },
    );
    return { user, token };
  }
}
