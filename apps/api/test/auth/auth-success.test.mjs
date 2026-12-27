import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import test from 'node:test';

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
  { PasswordService },
  cookieModule,
  verificationModule,
] = await Promise.all([
  loadModule('modules/auth/auth.service.js'),
  loadModule('modules/auth/auth.resolver.js'),
  loadModule('modules/auth/password-recovery.service.js'),
  loadModule('modules/security/password.service.js'),
  loadModule('modules/auth/session-cookie.js'),
  loadModule('common/verification-code.js'),
]);

const { SESSION_COOKIE_NAME } = cookieModule;
const { hashVerificationCode } = verificationModule;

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

async function withVerificationSecret(callback) {
  const previous = process.env.BUSINESS_EMAIL_VERIFICATION_SECRET;

  process.env.BUSINESS_EMAIL_VERIFICATION_SECRET =
    'auth-test-verification-secret-at-least-32-characters';

  try {
    return await callback();
  } finally {
    if (previous === undefined) {
      delete process.env.BUSINESS_EMAIL_VERIFICATION_SECRET;
    } else {
      process.env.BUSINESS_EMAIL_VERIFICATION_SECRET = previous;
    }
  }
}

test('AUTH SUCCESS: sign-up creates a business account and its store', async () => {
  let createdUser;
  let createdStore;

  const transaction = {
    userBusiness: {
      create: async ({ data }) => {
        createdUser = data;
        return { id: 'business-1' };
      },
    },
  };

  const service = createAuthService({
    prisma: {
      $transaction: (callback) => callback(transaction),
    },
    passwordService: {
      hashPassword: async (password) => `hashed-${password}`,
    },
    storeService: {
      createForBusiness: async (userId, storeName) => {
        createdStore = { userId, storeName };
      },
    },
  });

  const result = await service.register({
    username: '  testowner  ',
    storeName: '  Test Store  ',
    password: 'Password123',
  });

  assert.deepEqual(result, {
    id: 'business-1',
    username: 'testowner',
  });

  assert.deepEqual(createdUser, {
    username: 'testowner',
    passwordHash: 'hashed-Password123',
  });

  assert.deepEqual(createdStore, {
    userId: 'business-1',
    storeName: 'Test Store',
  });
});

test('AUTH SUCCESS: sign-in authenticates credentials and creates a business session', async () => {
  let sessionOwner;

  const expiresAt = new Date(Date.now() + 86_400_000);

  const service = createAuthService({
    prisma: {
      userBusiness: {
        findUnique: async () => ({
          id: 'business-1',
          username: 'testowner',
          passwordHash: 'hashed-password',
        }),
      },
    },
    passwordService: {
      verifyPassword: async (password, passwordHash) =>
        password === 'Password123' && passwordHash === 'hashed-password',
    },
    sessionsService: {
      create: async (owner) => {
        sessionOwner = owner;
        return {
          sessionToken: 'valid-session-token',
          expiresAt,
        };
      },
    },
  });

  const result = await service.login({
    username: '  testowner  ',
    password: 'Password123',
  });

  assert.deepEqual(result, {
    user: {
      id: 'business-1',
      username: 'testowner',
    },
    sessionToken: 'valid-session-token',
    expiresAt,
  });

  assert.deepEqual(sessionOwner, {
    type: 'business',
    userId: 'business-1',
  });
});

test('AUTH SUCCESS: Google new account creates a business account and onboarding session', async () => {
  const created = {
    user: false,
    email: false,
    oauth: false,
    onboarding: false,
  };

  const transaction = {
    businessEmail: {
      deleteMany: async () => ({}),
      create: async ({ data }) => {
        created.email = data;
      },
    },
    userBusiness: {
      create: async () => {
        created.user = true;
        return { id: 'business-new' };
      },
    },
    oAuthAccount: {
      create: async ({ data }) => {
        created.oauth = data;
      },
    },
  };

  const expiresAt = new Date(Date.now() + 86_400_000);

  const service = createAuthService({
    prisma: {
      oAuthAccount: {
        findUnique: async () => null,
      },
      businessEmail: {
        findFirst: async () => null,
      },
      $transaction: (callback) => callback(transaction),
    },
    sessionsService: {
      createOnboarding: async (userId) => {
        created.onboarding = true;
        assert.equal(userId, 'business-new');

        return {
          sessionToken: 'onboarding-token',
          expiresAt,
        };
      },
    },
    googleAuthService: {
      verifyAuthorizationCode: async (code, origin) => ({
        subject: 'google-subject-new',
        email: 'new@example.com',
      }),
    },
  });

  const result = await service.googleLogin(
    'google-authorization-code',
    'http://localhost:3000',
  );

  assert.deepEqual(result, {
    requiresOnboarding: true,
    sessionToken: 'onboarding-token',
    expiresAt,
  });

  assert.equal(created.user, true);
  assert.equal(created.email.normalizedEmail, 'new@example.com');
  assert.equal(created.email.verifiedAt instanceof Date, true);
  assert.equal(created.oauth.provider, 'google');
  assert.equal(created.oauth.providerSubject, 'google-subject-new');
  assert.equal(created.onboarding, true);
});

test('AUTH SUCCESS: Google existing account creates a normal business session', async () => {
  const expiresAt = new Date(Date.now() + 86_400_000);

  const service = createAuthService({
    prisma: {
      oAuthAccount: {
        findUnique: async () => ({
          userBusinessId: 'business-existing',
        }),
      },
      userBusiness: {
        findUnique: async () => ({
          username: 'existingowner',
          store: { id: 'store-existing' },
        }),
      },
    },
    sessionsService: {
      create: async (owner) => {
        assert.deepEqual(owner, {
          type: 'business',
          userId: 'business-existing',
        });

        return {
          sessionToken: 'existing-session',
          expiresAt,
        };
      },
    },
    googleAuthService: {
      verifyAuthorizationCode: async () => ({
        subject: 'google-existing',
        email: 'existing@example.com',
      }),
    },
  });

  const result = await service.googleLogin(
    'google-authorization-code',
    'http://localhost:3000',
  );

  assert.deepEqual(result, {
    requiresOnboarding: false,
    sessionToken: 'existing-session',
    expiresAt,
  });
});

test('AUTH SUCCESS: Google verified email links to an existing business account', async () => {
  let linkedAccount;

  const expiresAt = new Date(Date.now() + 86_400_000);

  const service = createAuthService({
    prisma: {
      oAuthAccount: {
        findUnique: async () => null,
        create: async ({ data }) => {
          linkedAccount = data;
        },
      },
      businessEmail: {
        findFirst: async () => ({
          userBusinessId: 'business-verified',
        }),
      },
      userBusiness: {
        findUnique: async () => ({
          username: 'verifiedowner',
          store: { id: 'store-verified' },
        }),
      },
    },
    sessionsService: {
      create: async () => ({
        sessionToken: 'verified-session',
        expiresAt,
      }),
    },
    googleAuthService: {
      verifyAuthorizationCode: async () => ({
        subject: 'google-verified',
        email: 'verified@example.com',
      }),
    },
  });

  const result = await service.googleLogin(
    'google-authorization-code',
    'http://localhost:3000',
  );

  assert.equal(linkedAccount.userBusinessId, 'business-verified');
  assert.equal(linkedAccount.providerSubject, 'google-verified');
  assert.equal(result.requiresOnboarding, false);
  assert.equal(result.sessionToken, 'verified-session');
});

test('AUTH SUCCESS: Google onboarding completes and rotates the onboarding session', async () => {
  let updatedUsername;
  let createdStore;
  let rotatedSession;

  const expiresAt = new Date(Date.now() + 86_400_000);

  const transaction = {
    userBusiness: {
      findUnique: async () => ({
        username: null,
        store: null,
      }),
      updateMany: async ({ data }) => {
        updatedUsername = data.username;
        return { count: 1 };
      },
    },
  };

  const service = createAuthService({
    prisma: {
      $transaction: (callback) => callback(transaction),
    },
    storeService: {
      createForBusiness: async (userId, storeName) => {
        createdStore = { userId, storeName };
      },
    },
    sessionsService: {
      rotateOnboarding: async (userId, token) => {
        rotatedSession = { userId, token };

        return {
          sessionToken: 'completed-session',
          expiresAt,
        };
      },
    },
  });

  const result = await service.completeGoogleOnboarding(
    'business-new',
    'onboarding-token',
    {
      username: 'newowner',
      storeName: 'New Store',
    },
  );

  assert.deepEqual(result, {
    user: {
      id: 'business-new',
      username: 'newowner',
    },
    sessionToken: 'completed-session',
    expiresAt,
  });

  assert.equal(updatedUsername, 'newowner');
  assert.deepEqual(createdStore, {
    userId: 'business-new',
    storeName: 'New Store',
  });
  assert.deepEqual(rotatedSession, {
    userId: 'business-new',
    token: 'onboarding-token',
  });
});

test('AUTH SUCCESS: update password verifies the current password and saves the new hash', async () => {
  let updatedData;

  const service = createAuthService({
    prisma: {
      userBusiness: {
        findUnique: async () => ({
          passwordHash: 'current-hash',
        }),
        updateMany: async ({ data }) => {
          updatedData = data;
          return { count: 1 };
        },
      },
    },
    passwordService: {
      verifyPassword: async (password, hash) =>
        password === 'Current123' && hash === 'current-hash',
      hashPassword: async (password) => `new-hash-${password}`,
    },
  });

  const result = await service.updatePassword('business-1', {
    currentPassword: 'Current123',
    newPassword: 'NewPassword456',
    confirmPassword: 'NewPassword456',
  });

  assert.equal(result, true);
  assert.deepEqual(updatedData, {
    passwordHash: 'new-hash-NewPassword456',
  });
});

test('AUTH SUCCESS: password reset request creates a challenge and sends a verification email', async () => {
  await withVerificationSecret(async () => {
    let createdChallenge;
    let sentEmail;

    const transaction = {
      passwordResetChallenge: {
        updateMany: async () => ({ count: 0 }),
        create: async ({ data }) => {
          createdChallenge = data;
        },
      },
    };

    const service = createPasswordRecoveryService({
      prisma: {
        businessEmail: {
          findFirst: async () => ({
            id: 'email-1',
            email: 'owner@example.com',
            userBusinessId: 'business-1',
          }),
        },
        passwordResetChallenge: {
          findFirst: async () => null,
        },
        $transaction: (callback) => callback(transaction),
      },
      mailService: {
        sendEmail: async (email) => {
          sentEmail = email;
        },
      },
    });

    const result = await service.requestPasswordReset(' OWNER@EXAMPLE.COM ');

    assert.match(result.challengeId, /^[a-f0-9]{64}$/);
    assert.equal(result.resendSeconds, 45);
    assert.equal(createdChallenge.userBusinessId, 'business-1');
    assert.equal(createdChallenge.businessEmailId, 'email-1');
    assert.equal(createdChallenge.codeHash.length, 64);
    assert.equal(sentEmail.to, 'owner@example.com');
    assert.match(sentEmail.subject, /password reset/i);
  });
});

test('AUTH SUCCESS: password reset verification issues a token and resets the password', async () => {
  await withVerificationSecret(async () => {
    const challengeId = 'a'.repeat(64);
    const code = '123456';
    let savedToken;
    let savedPasswordHash;

    const transaction = {
      passwordResetChallenge: {
        updateMany: async () => ({ count: 1 }),
      },
      passwordResetToken: {
        updateMany: async ({ where }) => ({
          count: where.id === 'reset-token-1' ? 1 : 0,
        }),
        create: async ({ data }) => {
          savedToken = data;
        },
      },
      userBusiness: {
        update: async ({ data }) => {
          savedPasswordHash = data.passwordHash;
        },
      },
    };

    const service = createPasswordRecoveryService({
      prisma: {
        passwordResetChallenge: {
          findUnique: async () => ({
            id: challengeId,
            userBusinessId: 'business-1',
            codeHash: hashVerificationCode(code, 'password-reset'),
            expiresAt: new Date(Date.now() + 600_000),
            attempts: 0,
            consumedAt: null,
          }),
        },
        passwordResetToken: {
          findUnique: async () => ({
            id: 'reset-token-1',
            userBusinessId: 'business-1',
            expiresAt: new Date(Date.now() + 600_000),
            consumedAt: null,
          }),
        },
        $transaction: (callback) => callback(transaction),
      },
      passwordService: {
        hashPassword: async (password) => `reset-hash-${password}`,
      },
    });

    const verification = await service.verifyPasswordResetCode(
      challengeId,
      code,
    );

    assert.equal(typeof verification.token, 'string');
    assert.equal(verification.expiresAt instanceof Date, true);
    assert.equal(savedToken.userBusinessId, 'business-1');
    assert.equal(savedToken.tokenHash.length, 64);

    const result = await service.resetPassword({
      token: verification.token,
      newPassword: 'UpdatedPassword123',
      confirmPassword: 'UpdatedPassword123',
    });

    assert.deepEqual(result, { success: true });
    assert.equal(savedPasswordHash, 'reset-hash-UpdatedPassword123');
  });
});

test('AUTH SUCCESS: password service hashes passwords and verifies them', async () => {
  const service = new PasswordService();

  const passwordHash = await service.hashPassword('Password123');

  assert.notEqual(passwordHash, 'Password123');
  assert.equal(await service.verifyPassword('Password123', passwordHash), true);
  assert.equal(
    await service.verifyPassword('WrongPassword123', passwordHash),
    false,
  );
});

test('AUTH SUCCESS: login resolver sets the session cookie', async () => {
  const expiresAt = new Date(Date.now() + 86_400_000);
  let cookie;

  const resolver = createAuthResolver(
    {
      login: async () => ({
        user: {
          id: 'business-1',
          username: 'testowner',
        },
        sessionToken: 'session-token',
        expiresAt,
      }),
    },
    {},
  );

  const result = await resolver.login(
    {
      username: 'testowner',
      password: 'Password123',
    },
    {
      res: {
        cookie: (...args) => {
          cookie = args;
        },
      },
    },
  );

  assert.equal(result.user.id, 'business-1');
  assert.equal(cookie[0], SESSION_COOKIE_NAME);
  assert.equal(cookie[1], 'session-token');
  assert.equal(cookie[2].httpOnly, true);
  assert.equal(cookie[2].sameSite, 'lax');
  assert.equal(cookie[2].path, '/');
  assert.deepEqual(cookie[2].expires, expiresAt);
});

test('AUTH SUCCESS: logout revokes the current session and clears the cookie', async () => {
  let revokedToken;
  let clearedCookie;

  const resolver = createAuthResolver(
    {},
    {
      revoke: async (token) => {
        revokedToken = token;
      },
    },
  );

  const result = await resolver.logout({
    req: {
      headers: {
        cookie: `${SESSION_COOKIE_NAME}=session-token`,
      },
    },
    res: {
      clearCookie: (...args) => {
        clearedCookie = args;
      },
    },
  });

  assert.equal(result, true);
  assert.equal(revokedToken, 'session-token');
  assert.equal(clearedCookie[0], SESSION_COOKIE_NAME);
});
