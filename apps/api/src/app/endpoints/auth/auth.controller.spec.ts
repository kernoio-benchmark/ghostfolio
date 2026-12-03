import { CustomThrottlerGuard } from '@ghostfolio/api/guards/custom-throttler.guard';
import { ConfigurationService } from '@ghostfolio/api/services/configuration/configuration.service';

import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';

import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { WebAuthService } from './web-auth.service';

describe('AuthController', () => {
  let app: INestApplication;
  let baseUrl: string;

  const authService = {
    validateAnonymousLogin: jest.fn()
  };

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        { provide: AuthService, useValue: authService },
        { provide: ConfigurationService, useValue: { get: jest.fn() } },
        { provide: WebAuthService, useValue: {} }
      ]
    })
      .overrideGuard(CustomThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleRef.createNestApplication({ logger: false });
    await app.listen(0, '127.0.0.1');

    baseUrl = `${await app.getUrl()}/auth`;
  });

  afterAll(async () => {
    await app.close();
  });

  afterEach(() => {
    jest.resetAllMocks();
  });

  describe('POST /auth/anonymous', () => {
    const signIn = () =>
      fetch(`${baseUrl}/anonymous`, {
        body: JSON.stringify({ accessToken: 'access-token' }),
        headers: { 'Content-Type': 'application/json' },
        method: 'POST'
      });

    it('returns the auth token with no-store caching headers', async () => {
      authService.validateAnonymousLogin.mockResolvedValue('auth-token');

      const response = await signIn();

      expect(response.status).toBe(201);
      expect(await response.json()).toEqual({ authToken: 'auth-token' });
      expect(response.headers.get('cache-control')).toBe('no-store');
      expect(response.headers.get('pragma')).toBe('no-cache');
    });

    it('returns 403 without the token caching headers when sign-in fails', async () => {
      authService.validateAnonymousLogin.mockRejectedValue(new Error());

      const response = await signIn();

      expect(response.status).toBe(403);
      expect(response.headers.get('cache-control')).toBeNull();
      expect(response.headers.get('pragma')).toBeNull();
    });
  });
});
