import User, { IUser } from "../models/user.model";

export interface IUserRepository {
  findByNumber(phoneNumber: string): Promise<IUser | null>;
  findByEmail(email: string): Promise<IUser | null>;
  create(user: IUser): Promise<IUser>;
  findById(id: string): Promise<IUser | null>;
  findAll(): Promise<IUser[]>;
  update(id: string, user: Partial<IUser>): Promise<IUser | null>;
  delete(id: string): Promise<boolean>;
  changePassword(id: string, newPassword: string): Promise<IUser | null>;
  //admin user manipulate
  findAllUsers(
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<{ data: IUser[]; total: number } | null>;
  editUser(id: string, user: Partial<IUser>): Promise<IUser | null>;
  deleteUser(id: string): Promise<boolean>;
  viewUser(id: string): Promise<IUser | null>;
  searchUsers(query: string, excludeUserId: string): Promise<IUser[]>;
}

export class UserRepository implements IUserRepository {
  async findByNumber(phoneNumber: string): Promise<IUser | null> {
    const foundUser = await User.findOne({ phoneNumber: phoneNumber });
    return foundUser;
  }
  async findByEmail(email: string): Promise<IUser | null> {
    const foundUser = await User.findOne({ email: email });
    return foundUser;
  }
  async create(user: IUser): Promise<IUser> {
    const createdUser = await User.create(user);
    return createdUser;
  }
  async findById(id: string): Promise<IUser | null> {
    const foundUser = await User.findById(id);
    return foundUser;
  }
  async findAll(): Promise<IUser[]> {
    const users = await User.find();
    return users;
  }
  async update(id: string, user: Partial<IUser>): Promise<IUser | null> {
    const updatedUser = await User.findByIdAndUpdate(id, user, { new: true });
    return updatedUser;
  }
  async delete(id: string): Promise<boolean> {
    const deletedUser = await User.findByIdAndDelete(id);
    return !!deletedUser; // return true if deleted, false if not found
  }
  async changePassword(id: string, newPassword: string): Promise<IUser | null> {
    const updatedUser = await User.findByIdAndUpdate(
      id,
      { password: newPassword },
      { new: true },
    );
    return updatedUser;
  }
  async findAllUsers(
    page?: number,
    limit?: number,
    search?: string,
  ): Promise<{ data: IUser[]; total: number } | null> {
    const query: any = {};
    if (search) {
      query.$or = [
        { fullName: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }
    const total = await User.countDocuments(query);
    const data = await User.find(query)
      .skip((page - 1) * limit)
      .limit(limit);
    return { data, total };
  }
  async editUser(id: string, user: Partial<IUser>): Promise<IUser | null> {
    const updatedUser = await User.findByIdAndUpdate(id, user, { new: true });
    return updatedUser;
  }
  async deleteUser(id: string): Promise<boolean> {
    const deletedUser = await User.findByIdAndDelete(id);
    return !!deletedUser; // return true if deleted, false if not found
  }
  async viewUser(id: string): Promise<IUser | null> {
    const foundUser = await User.findById(id);
    return foundUser;
  }
  async searchUsers(query: string, excludeUserId: string): Promise<IUser[]> {
    const users = await User.find({
      _id: { $ne: excludeUserId },
      $or: [
        { fullName: { $regex: query, $options: "i" } },
        { email: { $regex: query, $options: "i" } },
        { phoneNumber: { $regex: query, $options: "i" } },
      ],
    })
      .select("-password")
      .limit(20);
    return users;
  }
}
