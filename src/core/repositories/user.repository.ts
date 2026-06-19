import { CreateUserInput, User } from '../../models/user.model';

export interface UserRepository {
  findByEmail(email: string): Promise<User | null>;
  create(data: CreateUserInput): Promise<User>;
}