import { prismaClient } from '../database/prisma/client';
import { CreateUserInput, User } from '../models/user.model';
import { UserRepository } from '../core/repositories/user.repository';

type PrismaUserRecord = {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  role: string;
  createdAt: Date;
  updatedAt: Date;
};

function mapUser(record: PrismaUserRecord): User {
  return {
    id: record.id,
    name: record.name,
    email: record.email,
    passwordHash: record.passwordHash,
    role: record.role as User['role'],
    createdAt: record.createdAt,
    updatedAt: record.updatedAt
  };
}

export class PrismaUserRepository implements UserRepository {
  async findByEmail(email: string): Promise<User | null> {
    const user = (await prismaClient.user.findUnique({
      where: { email }
    })) as PrismaUserRecord | null;

    return user ? mapUser(user) : null;
  }

  async create(data: CreateUserInput): Promise<User> {
    const user = (await prismaClient.user.create({
      data: {
        name: data.name,
        email: data.email,
        passwordHash: data.passwordHash,
        role: data.role ?? 'OPERATOR'
      }
    })) as PrismaUserRecord;

    return mapUser(user);
  }
}