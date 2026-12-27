import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';
import {
  BadRequestException,
  ForbiddenException,
  InternalServerErrorException,
  UnauthorizedException,
} from '@nestjs/common';

const directory = dirname(fileURLToPath(import.meta.url));

async function loadModule(modulePath) {
  const candidates = [
    resolve(directory, '../../dist/src', modulePath),
    resolve(directory, '../../dist', modulePath),
  ];

  const file = candidates.find(existsSync);

  if (!file) {
    throw new Error(
      `Compiled API module not found: ${modulePath}. Build the API before running auth tests.`,
    );
  }

  return import(pathToFileURL(file).href);
}

const [
  { AuthService },
  { AuthResolver },
  { PasswordRecoveryService },
  { GoogleAuthService },
  { SessionsService },
  businessSessionModule,
  cookieModule,
  verificationModule,
] = await Promise.all([
  loadModule('modules/auth/auth.service.js'),
  loadModule('modules/auth/auth.resolver.js'),
  loadModule('modules/auth/password-recovery.service.js'),
  loadModule('modules/auth/google-auth.service.js'),
  loadModule('modules/sessions/sessions.service.js'),
  loadModule('modules/auth/business-session.js'),
  loadModule('modules/auth/session-cookie.js'),
  loadModule('common/verification-code.js'),
]);

const { getBusinessUser, getOnboardingBusinessUser } = businessSessionModule;
const { SESSION_COOKIE_NAME, getSessionToken } = cookieModule;
const { hashVerificationCode, MAX_VERIFICATION_ATTEMPTS } = verificationModule;

function createAuthService({
  prisma = {},
  sessionsService = {},
  passwordService = {},
  storeService = {},
  googleAuthService = {},
} = {}) {
  return new AuthService(
    prisma,
    sessionsService,
    passwordService,
    storeService,
    googleAuthService,
  );
}

function createPasswordRecoveryService({
  prisma = {},
  passwordService = {},
  mailService = {},
} = {}) {
  return new PasswordRecoveryService(prisma, passwordService, mailService);
}

function createAuthResolver(authService = {}, sessionsService = {}) {
  return new AuthResolver(authService, {}, sessionsService);
}

async function withEnv(values, callback) {
  const previous = {};

  for (const [key, value] of Object.entries(values)) {
    previous[key] = process.env[key];

    if (value === null) {
      delete process.env[key];
    } else {
      process.env[key] = value;
    }
  }

  try {
    return await callback();
  } finally {
    for (const [key, value] of Object.entries(previous)) {
      if (value === undefined) {
        delete process.env[key];
      } else {
        process.env[key] = value;
      }
    }
  }
}

async function withVerificationSecret(callback) {
  return withEnv(
    {
      BUSINESS_EMAIL_VERIFICATION_SECRET:
        'auth-test-verification-secret-at-least-32-characters',
    },
    callback,
  );
}

test('AUTH SECURITY: sign-up rejects usernames shorter than three characters', async () => {
  const service = createAuthService();

  await assert.rejects(
    service.register({
      username: 'ab',
      storeName: 'Valid Store',
      password: 'Password123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: sign-up rejects empty store names', async () => {
  const service = createAuthService();

  await assert.rejects(
    service.register({
      username: 'validuser',
      storeName: '   ',
      password: 'Password123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: sign-up rejects passwords without a letter and a number', async () => {
  const service = createAuthService();

  for (const password of ['12345678', 'OnlyLetters', '!!!!!!']) {
    await assert.rejects(
      service.register({
        username: 'validuser',
        storeName: 'Valid Store',
        password,
      }),
      BadRequestException,
    );
  }
});

test('AUTH SECURITY: sign-in rejects missing usernames', async () => {
  const service = createAuthService();

  await assert.rejects(
    service.login({
      username: '  ',
      password: 'Password123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: sign-in rejects missing passwords', async () => {
  const service = createAuthService();

  await assert.rejects(
    service.login({
      username: 'validuser',
      password: '',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: sign-in rejects invalid credentials', async () => {
  const service = createAuthService({
    prisma: {
      userBusiness: {
        findUnique: async () => ({
          id: 'business-1',
          username: 'validuser',
          passwordHash: 'hashed-password',
        }),
      },
    },
    passwordService: {
      verifyPassword: async () => false,
    },
  });

  await assert.rejects(
    service.login({
      username: 'validuser',
      password: 'WrongPassword123',
    }),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: sign-in rejects accounts without a password hash', async () => {
  const service = createAuthService({
    prisma: {
      userBusiness: {
        findUnique: async () => ({
          id: 'business-1',
          username: 'validuser',
          passwordHash: null,
        }),
      },
    },
  });

  await assert.rejects(
    service.login({
      username: 'validuser',
      password: 'Password123',
    }),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: Google authentication rejects missing configuration', async () => {
  await withEnv(
    {
      GOOGLE_CLIENT_ID: null,
      GOOGLE_CLIENT_SECRET: null,
    },
    async () => {
      const service = new GoogleAuthService();

      await assert.rejects(
        service.verifyAuthorizationCode(
          'authorization-code',
          'http://localhost:3000',
        ),
        InternalServerErrorException,
      );
    },
  );
});

test('AUTH SECURITY: Google authentication rejects an empty authorization code', async () => {
  await withEnv(
    {
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
    },
    async () => {
      const service = new GoogleAuthService();

      await assert.rejects(
        service.verifyAuthorizationCode('   ', 'http://localhost:3000'),
        UnauthorizedException,
      );
    },
  );
});

test('AUTH SECURITY: Google authentication rejects oversized authorization codes', async () => {
  await withEnv(
    {
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
    },
    async () => {
      const service = new GoogleAuthService();

      await assert.rejects(
        service.verifyAuthorizationCode(
          'a'.repeat(4097),
          'http://localhost:3000',
        ),
        UnauthorizedException,
      );
    },
  );
});

test('AUTH SECURITY: Google authentication rejects unapproved origins', async () => {
  await withEnv(
    {
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      CORS_ORIGINS: 'http://localhost:3000',
    },
    async () => {
      const service = new GoogleAuthService();

      await assert.rejects(
        service.verifyAuthorizationCode(
          'authorization-code',
          'https://attacker.example',
        ),
        ForbiddenException,
      );
    },
  );
});

test('AUTH SECURITY: Google authentication rejects origins containing paths', async () => {
  await withEnv(
    {
      GOOGLE_CLIENT_ID: 'test-client-id',
      GOOGLE_CLIENT_SECRET: 'test-client-secret',
      CORS_ORIGINS: 'http://localhost:3000',
    },
    async () => {
      const service = new GoogleAuthService();

      await assert.rejects(
        service.verifyAuthorizationCode(
          'authorization-code',
          'http://localhost:3000/attacker',
        ),
        ForbiddenException,
      );
    },
  );
});

test('AUTH SECURITY: Google resolver rejects requests without the expected request header', async () => {
  let googleLoginCalled = false;

  const resolver = createAuthResolver(
    {
      googleLogin: async () => {
        googleLoginCalled = true;
      },
    },
    {},
  );

  await assert.rejects(
    resolver.googleLogin('authorization-code', {
      req: {
        headers: {
          origin: 'http://localhost:3000',
        },
      },
      res: {
        cookie: () => {},
      },
    }),
    UnauthorizedException,
  );

  assert.equal(googleLoginCalled, false);
});

test('AUTH SECURITY: Google resolver rejects requests without an origin', async () => {
  const resolver = createAuthResolver(
    {
      googleLogin: async () => {},
    },
    {},
  );

  await assert.rejects(
    resolver.googleLogin('authorization-code', {
      req: {
        headers: {
          'x-requested-with': 'XmlHttpRequest',
        },
      },
      res: {
        cookie: () => {},
      },
    }),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: Google onboarding rejects requests without an onboarding session', async () => {
  const resolver = createAuthResolver(
    {},
    {
      validateOnboarding: async () => null,
    },
  );

  await assert.rejects(
    resolver.myGoogleOnboarding({
      req: {
        headers: {},
      },
      res: {},
    }),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: Google onboarding completion rejects missing onboarding authentication', async () => {
  const resolver = createAuthResolver(
    {},
    {
      validateOnboarding: async () => null,
    },
  );

  await assert.rejects(
    resolver.completeGoogleOnboarding(
      {
        username: 'validuser',
        storeName: 'Valid Store',
      },
      {
        req: {
          headers: {},
        },
        res: {
          cookie: () => {},
        },
      },
    ),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: business session access rejects missing authentication', async () => {
  await assert.rejects(
    getBusinessUser(
      {
        headers: {},
      },
      {
        validate: async () => null,
      },
    ),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: business session access rejects invalid session tokens', async () => {
  await assert.rejects(
    getBusinessUser(
      {
        headers: {
          cookie: `${SESSION_COOKIE_NAME}=invalid-token`,
        },
      },
      {
        validate: async () => null,
      },
    ),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: onboarding session access rejects missing authentication', async () => {
  await assert.rejects(
    getOnboardingBusinessUser(
      {
        headers: {},
      },
      {
        validateOnboarding: async () => null,
      },
    ),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: password update rejects an incorrect current password', async () => {
  const service = createAuthService({
    prisma: {
      userBusiness: {
        findUnique: async () => ({
          passwordHash: 'current-hash',
        }),
      },
    },
    passwordService: {
      verifyPassword: async () => false,
    },
  });

  await assert.rejects(
    service.updatePassword('business-1', {
      currentPassword: 'WrongPassword123',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: password update allows accounts without a password hash to add one', async () => {
  let updatedRecord;

  const service = createAuthService({
    prisma: {
      userBusiness: {
        findUnique: async () => ({
          passwordHash: null,
        }),
        updateMany: async (args) => {
          updatedRecord = args;
          return { count: 1 };
        },
      },
    },
    passwordService: {
      hashPassword: async (password) => `new-hash-${password}`,
    },
  });

  const result = await service.updatePassword('business-1', {
    newPassword: 'NewPassword123',
    confirmPassword: 'NewPassword123',
  });

  assert.equal(result, true);
  assert.deepEqual(updatedRecord, {
    where: {
      id: 'business-1',
      passwordHash: null,
    },
    data: {
      passwordHash: 'new-hash-NewPassword123',
    },
  });
});

test('AUTH SECURITY: password reset rejects invalid email addresses', async () => {
  const service = createPasswordRecoveryService();

  for (const email of ['', 'invalid', 'missing@', 'a'.repeat(255)]) {
    await assert.rejects(
      service.requestPasswordReset(email),
      BadRequestException,
    );
  }
});

test('AUTH SECURITY: password reset rejects requests when verification is not configured', async () => {
  await withEnv(
    {
      BUSINESS_EMAIL_VERIFICATION_SECRET: null,
    },
    async () => {
      const service = createPasswordRecoveryService();

      await assert.rejects(
        service.requestPasswordReset('owner@example.com'),
        InternalServerErrorException,
      );
    },
  );
});

test('AUTH SECURITY: password reset rejects unknown business email addresses', async () => {
  await withVerificationSecret(async () => {
    const service = createPasswordRecoveryService({
      prisma: {
        businessEmail: {
          findFirst: async () => null,
        },
      },
    });

    await assert.rejects(
      service.requestPasswordReset('unknown@example.com'),
      BadRequestException,
    );
  });
});

test('AUTH SECURITY: password reset rejects unverified business email addresses', async () => {
  await withVerificationSecret(async () => {
    let lookupCount = 0;

    const service = createPasswordRecoveryService({
      prisma: {
        businessEmail: {
          findFirst: async () => {
            lookupCount += 1;

            return lookupCount === 1 ? null : { id: 'email-1' };
          },
        },
      },
    });

    await assert.rejects(
      service.requestPasswordReset('unverified@example.com'),
      BadRequestException,
    );
  });
});

test('AUTH SECURITY: password reset verification rejects malformed challenge IDs and codes', async () => {
  const service = createPasswordRecoveryService();

  await assert.rejects(
    service.verifyPasswordResetCode('invalid-id', '123456'),
    BadRequestException,
  );

  await assert.rejects(
    service.verifyPasswordResetCode('a'.repeat(64), 'invalid'),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset verification rejects unknown challenges', async () => {
  const service = createPasswordRecoveryService({
    prisma: {
      passwordResetChallenge: {
        findUnique: async () => null,
      },
    },
  });

  await assert.rejects(
    service.verifyPasswordResetCode('a'.repeat(64), '123456'),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset verification rejects consumed challenges', async () => {
  await withVerificationSecret(async () => {
    const service = createPasswordRecoveryService({
      prisma: {
        passwordResetChallenge: {
          findUnique: async () => ({
            id: 'a'.repeat(64),
            consumedAt: new Date(),
          }),
        },
      },
    });

    await assert.rejects(
      service.verifyPasswordResetCode('a'.repeat(64), '123456'),
      BadRequestException,
    );
  });
});

test('AUTH SECURITY: password reset verification rejects expired challenges', async () => {
  await withVerificationSecret(async () => {
    let consumed = false;

    const service = createPasswordRecoveryService({
      prisma: {
        passwordResetChallenge: {
          findUnique: async () => ({
            id: 'a'.repeat(64),
            userBusinessId: 'business-1',
            codeHash: hashVerificationCode('123456', 'password-reset'),
            expiresAt: new Date(Date.now() - 1000),
            attempts: 0,
            consumedAt: null,
          }),
          updateMany: async () => {
            consumed = true;
            return { count: 1 };
          },
        },
      },
    });

    await assert.rejects(
      service.verifyPasswordResetCode('a'.repeat(64), '123456'),
      BadRequestException,
    );

    assert.equal(consumed, true);
  });
});

test('AUTH SECURITY: password reset verification enforces the maximum attempt limit', async () => {
  await withVerificationSecret(async () => {
    const service = createPasswordRecoveryService({
      prisma: {
        passwordResetChallenge: {
          findUnique: async () => ({
            id: 'a'.repeat(64),
            userBusinessId: 'business-1',
            codeHash: hashVerificationCode('123456', 'password-reset'),
            expiresAt: new Date(Date.now() + 600_000),
            attempts: MAX_VERIFICATION_ATTEMPTS,
            consumedAt: null,
          }),
        },
      },
    });

    await assert.rejects(
      service.verifyPasswordResetCode('a'.repeat(64), '123456'),
      BadRequestException,
    );
  });
});

test('AUTH SECURITY: password reset verification counts incorrect codes', async () => {
  await withVerificationSecret(async () => {
    let attemptsUpdated = false;

    const service = createPasswordRecoveryService({
      prisma: {
        passwordResetChallenge: {
          findUnique: async () => ({
            id: 'a'.repeat(64),
            userBusinessId: 'business-1',
            codeHash: hashVerificationCode('123456', 'password-reset'),
            expiresAt: new Date(Date.now() + 600_000),
            attempts: 0,
            consumedAt: null,
          }),
          updateMany: async () => {
            attemptsUpdated = true;
            return { count: 1 };
          },
        },
      },
    });

    await assert.rejects(
      service.verifyPasswordResetCode('a'.repeat(64), '654321'),
      BadRequestException,
    );

    assert.equal(attemptsUpdated, true);
  });
});

test('AUTH SECURITY: password reset rejects passwords that do not satisfy the password rules', async () => {
  const service = createPasswordRecoveryService();

  await assert.rejects(
    service.resetPassword({
      token: 'valid-token',
      newPassword: 'short',
      confirmPassword: 'short',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset rejects mismatched password confirmation', async () => {
  const service = createPasswordRecoveryService();

  await assert.rejects(
    service.resetPassword({
      token: 'valid-token',
      newPassword: 'NewPassword123',
      confirmPassword: 'DifferentPassword123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset rejects empty tokens', async () => {
  const service = createPasswordRecoveryService();

  await assert.rejects(
    service.resetPassword({
      token: '   ',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset rejects unknown tokens', async () => {
  const service = createPasswordRecoveryService({
    prisma: {
      passwordResetToken: {
        findUnique: async () => null,
      },
    },
  });

  await assert.rejects(
    service.resetPassword({
      token: 'unknown-token',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset rejects expired tokens', async () => {
  const service = createPasswordRecoveryService({
    prisma: {
      passwordResetToken: {
        findUnique: async () => ({
          id: 'reset-token-1',
          userBusinessId: 'business-1',
          expiresAt: new Date(Date.now() - 1000),
          consumedAt: null,
        }),
        updateMany: async () => ({ count: 1 }),
      },
    },
  });

  await assert.rejects(
    service.resetPassword({
      token: 'expired-token',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: password reset rejects consumed tokens', async () => {
  const service = createPasswordRecoveryService({
    prisma: {
      passwordResetToken: {
        findUnique: async () => ({
          id: 'reset-token-1',
          userBusinessId: 'business-1',
          expiresAt: new Date(Date.now() + 600_000),
          consumedAt: new Date(),
        }),
      },
    },
  });

  await assert.rejects(
    service.resetPassword({
      token: 'consumed-token',
      newPassword: 'NewPassword123',
      confirmPassword: 'NewPassword123',
    }),
    BadRequestException,
  );
});

test('AUTH SECURITY: session cookie parser rejects missing and empty cookies', () => {
  assert.equal(getSessionToken({ headers: {} }), null);
  assert.equal(
    getSessionToken({
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=`,
      },
    }),
    null,
  );
});

test('AUTH SECURITY: session cookie parser extracts the expected session token', () => {
  assert.equal(
    getSessionToken({
      headers: {
        cookie: `other=value; ${SESSION_COOKIE_NAME}=session-token`,
      },
    }),
    'session-token',
  );
});

test('AUTH SECURITY: business session access rejects expired sessions', async () => {
  const service = new SessionsService({
    session: {
      findUnique: async () => ({
        id: 'session-1',
        expiresAt: new Date(Date.now() - 1000),
        isOnboarding: false,
        userBusiness: {
          id: 'business-1',
          username: 'validuser',
        },
      }),
      deleteMany: async () => ({ count: 1 }),
    },
  });

  const result = await service.validate('expired-session');

  assert.equal(result, null);
});

test('AUTH SECURITY: business session validation rejects onboarding sessions', async () => {
  const service = new SessionsService({
    session: {
      findUnique: async () => ({
        id: 'session-1',
        expiresAt: new Date(Date.now() + 600_000),
        isOnboarding: true,
        userBusiness: {
          id: 'business-1',
          username: null,
        },
      }),
    },
  });

  assert.equal(await service.validate('onboarding-session'), null);
});

test('AUTH SECURITY: onboarding session validation rejects regular business sessions', async () => {
  const service = new SessionsService({
    session: {
      findUnique: async () => ({
        id: 'session-1',
        expiresAt: new Date(Date.now() + 600_000),
        isOnboarding: false,
        userBusiness: {
          id: 'business-1',
          username: 'validuser',
          store: { id: 'store-1' },
        },
      }),
    },
  });

  assert.equal(await service.validateOnboarding('regular-session'), null);
});

test('AUTH SECURITY: session validation hashes tokens before database lookup', async () => {
  const token = 'raw-session-token';
  const expectedHash = createHash('sha256').update(token).digest('hex');
  let lookup;

  const service = new SessionsService({
    session: {
      findUnique: async ({ where }) => {
        lookup = where.tokenHash;

        return {
          id: 'session-1',
          expiresAt: new Date(Date.now() + 600_000),
          isOnboarding: false,
          userBusiness: {
            id: 'business-1',
            username: 'validuser',
          },
        };
      },
    },
  });

  const result = await service.validate(token);

  assert.equal(lookup, expectedHash);
  assert.equal(lookup.includes(token), false);
  assert.deepEqual(result, {
    id: 'business-1',
    username: 'validuser',
  });
});

test('AUTH SECURITY: protected password update rejects missing authentication', async () => {
  const resolver = createAuthResolver(
    {},
    {
      validate: async () => null,
    },
  );

  await assert.rejects(
    resolver.updateMyPassword(
      {
        currentPassword: 'Password123',
        newPassword: 'NewPassword123',
      },
      {
        req: {
          headers: {},
        },
      },
    ),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: logout all rejects missing authentication', async () => {
  const resolver = createAuthResolver(
    {},
    {
      validate: async () => null,
    },
  );

  await assert.rejects(
    resolver.logoutAll({
      req: {
        headers: {},
      },
      res: {
        clearCookie: () => {},
      },
    }),
    UnauthorizedException,
  );
});

test('AUTH SECURITY: current user query returns null without a session', async () => {
  const resolver = createAuthResolver(
    {},
    {
      validate: async () => null,
    },
  );

  const result = await resolver.me({
    req: {
      headers: {},
    },
    res: {
      clearCookie: () => {},
    },
  });

  assert.equal(result, null);
});

test('AUTH SECURITY: current user query clears an invalid session cookie', async () => {
  let clearedCookie;

  const resolver = createAuthResolver(
    {},
    {
      validate: async () => null,
    },
  );

  const result = await resolver.me({
    req: {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=invalid-token`,
      },
    },
    res: {
      clearCookie: (...args) => {
        clearedCookie = args;
      },
    },
  });

  assert.equal(result, null);
  assert.equal(clearedCookie[0], SESSION_COOKIE_NAME);
});
