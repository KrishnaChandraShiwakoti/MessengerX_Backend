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
  findAllUsers(): Promise<IUser[]>;
  editUser(id: string, user: Partial<IUser>): Promise<IUser | null>;
  deleteUser(id: string): Promise<boolean>;
  viewUser(id: string): Promise<IUser | null>;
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
  async findAllUsers(): Promise<IUser[]> {
    const users = await User.find();
    return users;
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
}
