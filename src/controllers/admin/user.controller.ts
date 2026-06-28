import { UserService } from "../../services/user.service";

const userService = new UserService();
interface QueryParams {
  page?: string;
  limit?: string;
  search?: string;
}
export class AdminUserController {
  async getAllUsers(req: any, res: any) {
    try {
      const { page, limit, search }: QueryParams = req.query;
      const { data, pagination } = await userService.getAllUsers(
        page,
        limit,
        search,
      );
      return res.status(200).json({
        success: true,
        message: "Users retrieved successfully",
        data: data,
        pagination: pagination,
      });
    } catch (e: Error | unknown | any) {
      return res.status(e?.status || 500).json({
        success: false,
        message: e?.message || "Failed to retrieve users",
      });
    }
  }
  async createUser(req: any, res: any) {
    try {
      const userData = req.body;
      const newUser = await userService.createUser(userData);
      return res.status(201).json({
        success: true,
        message: "User created successfully",
        data: newUser,
      });
    } catch (e: Error | unknown | any) {
      return res.status(e?.status || 500).json({
        success: false,
        message: e?.message || "Failed to create user",
      });
    }
  }
  async viewUser(req: any, res: any) {
    try {
      //:id
      const id = req.params.id;
      const user = await userService.viewUser(id);
      return res.status(200).json({
        success: true,
        message: "User retrieved successfully",
        data: user,
      });
    } catch (e: Error | unknown | any) {
      return res.status(e?.status || 500).json({
        success: false,
        message: e?.message || "Failed to retrieve user",
      });
    }
  }
  async updateUser(req: any, res: any) {
    try {
      const id = req.params.id;
      const userData = req.body;
      const updatedUser = await userService.updateUser(id, userData);
      return res.status(200).json({
        success: true,
        message: "User updated successfully",
        data: updatedUser,
      });
    } catch (e: Error | unknown | any) {
      return res.status(e?.status || 500).json({
        success: false,
        message: e?.message || "Failed to update user",
      });
    }
  }
  async deleteUser(req: any, res: any) {
    try {
      const id = req.params.id;
      await userService.deleteUser(id);
      return res.status(200).json({
        success: true,
        message: "User deleted successfully",
      });
    } catch (e: Error | unknown | any) {
      return res.status(e?.status || 500).json({
        success: false,
        message: e?.message || "Failed to delete user",
      });
    }
  }
}
