import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const mocks = vi.hoisted(() => ({
  registerMock: vi.fn(),
  loginMock: vi.fn()
}));

vi.mock('../src/config/container', () => ({
  authService: {
    register: mocks.registerMock,
    login: mocks.loginMock
  },
  simulationOrchestratorService: {},
  simulationRepository: {}
}));

import { createApp } from '../src/app';

describe('Auth routes', () => {
  beforeEach(() => {
    mocks.registerMock.mockReset();
    mocks.loginMock.mockReset();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('registers a user and returns a token', async () => {
    mocks.registerMock.mockResolvedValue({
      user: {
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'OPERATOR',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z')
      },
      token: 'token-123'
    });

    const response = await request(createApp())
      .post('/api/auth/register')
      .send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'password123'
      });

    expect(response.status).toBe(201);
    expect(response.body.token).toBe('token-123');
    expect(mocks.registerMock).toHaveBeenCalledWith({
      name: 'Alice',
      email: 'alice@example.com',
      password: 'password123'
    });
  });

  it('logs in a user and returns a token', async () => {
    mocks.loginMock.mockResolvedValue({
      user: {
        id: 'user-1',
        name: 'Alice',
        email: 'alice@example.com',
        role: 'OPERATOR',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
        updatedAt: new Date('2026-01-01T00:00:00.000Z')
      },
      token: 'token-456'
    });

    const response = await request(createApp())
      .post('/api/auth/login')
      .send({
        email: 'alice@example.com',
        password: 'password123'
      });

    expect(response.status).toBe(200);
    expect(response.body.token).toBe('token-456');
    expect(mocks.loginMock).toHaveBeenCalledWith({
      email: 'alice@example.com',
      password: 'password123'
    });
  });
});