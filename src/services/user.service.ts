import { UserRepository } from "../repositories/user.repository";
import {
  ChangePasswordDTO,
  CreateUserDTO,
  LoginUserDTO,
  UpdateUserDTO,
} from "../dtos/auth.dto";
import { HttpException } from "../exceptions/http-exception";
import bycrypt from "bcryptjs"; // to hash password

//jwt for token generation
import jwt from "jsonwebtoken";
import { SECRET_KEY } from "../config/constant";

const userRepository = new UserRepository();

export class UserService {
  async createUser(userData: CreateUserDTO) {
    // Check if phone string or email already exists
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
  async updateUser(id: string, updateData: UpdateUserDTO) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new HttpException(404, "User not found");
    }
    if (updateData.email && updateData.email !== user.email) {
      const existingUserByEmail = await userRepository.findByEmail(
        updateData.email,
      );
      if (existingUserByEmail) {
        throw new HttpException(400, "Email already exists");
      }
    }
    if (updateData.phoneNumber && updateData.phoneNumber !== user.phoneNumber) {
      const existingUserByUsername = await userRepository.findByNumber(
        updateData.phoneNumber,
      );
      if (existingUserByUsername) {
        throw new HttpException(400, "Number already exists");
      }
    }
    if (updateData.password) {
      updateData.password = await bycrypt.hash(updateData.password, 10);
    }
    const updatedUser = await userRepository.update(id, updateData);
    return updatedUser;
  }
  async changePassword(id: string, passwordData: ChangePasswordDTO) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new HttpException(404, "User not found");
    }
    //compare if current password match
    const isPasswordValid = await bycrypt.compare(
      passwordData.currentPassword,
      user.password,
    );
    if (!isPasswordValid) {
      throw new HttpException(400, "Invalid current password");
    }
    const hashedPassword = await bycrypt.hash(passwordData.newPassword, 10);
    const updatedUser = await userRepository.changePassword(id, hashedPassword);
    return updatedUser;
  }
  async getAllUsers(page?: string, limit?: string, search?: string) {
    const currentPage = page && parseInt(page) > 0 ? parseInt(page) : 1;
    const currentLimit = limit && parseInt(limit) > 0 ? parseInt(limit) : 10;
    const currentSearch = search && search.trim() !== "" ? search : undefined;
    const { data, total } = await userRepository.findAllUsers(
      currentPage,
      currentLimit,
      currentSearch,
    );
    const totalPages = Math.ceil(total / currentLimit);
    const pagination = {
      page: currentPage,
      limit: currentLimit,
      totalPages: totalPages,
      total: total,
    };
    return { data, pagination };
  }
  async editUser(id: string, updateData: UpdateUserDTO) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new HttpException(404, "User not found");
    }
    const updatedUser = await userRepository.editUser(id, updateData);
    return updatedUser;
  }
  async viewUser(id: string) {
    const user = await userRepository.viewUser(id);
    if (!user) {
      throw new HttpException(404, "User not found");
    }
    return user;
  }
  async deleteUser(id: string) {
    const user = await userRepository.findById(id);
    if (!user) {
      throw new HttpException(404, "User not found");
    }
    const deletedUser = await userRepository.deleteUser(id);
    return deletedUser;
  }
  async searchUsers(userId: string, query: string) {
    if (!query || query.trim().length < 2) {
      throw new HttpException(
        400,
        "Search query must be at least 2 characters",
      );
    }
    const users = await userRepository.searchUsers(query.trim(), userId);
    return users;
  }
}
