import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { SESSION_COOKIE_NAME } from '../src/modules/auth/session-cookie.js';
import { SessionsService } from '../src/modules/sessions/sessions.service.js';
import { MailService } from '../src/modules/mail/mail.service.js';
import { BusinessEmailResolver } from '../src/modules/business-email/business-email.resolver.js';
import { BusinessEmailService } from '../src/modules/business-email/business-email.service.js';

interface TestContext {
  req: Request;
}

function createContext(cookieHeader?: string): TestContext {
  return {
    req: {
      headers: { cookie: cookieHeader },
    } as Request,
  };
}

describe('BusinessEmailResolver', () => {
  const mailService = new MailService();
  const businessEmailService = new BusinessEmailService(prisma, mailService);
  const sessionsService = new SessionsService(prisma);
  const resolver = new BusinessEmailResolver(
    businessEmailService,
    sessionsService,
  );

  async function createAuthenticatedContext() {
    const business = await createBusinessFixture();

    const { sessionToken } = await sessionsService.create({
      type: 'business',
      userId: business.id,
    });

    return {
      business,
      context: createContext(`${SESSION_COOKIE_NAME}=${sessionToken}`),
    };
  }

  describe('authentication', () => {
    it('should reject listing without a session cookie', async () => {
      await expect(
        resolver.myBusinessEmails(createContext()),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should reject mutations without a session cookie', async () => {
      await expect(
        resolver.addBusinessEmail(createContext(), {
          email: 'owner@example.com',
        }),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });

    it('should reject an invalid session', async () => {
      await expect(
        resolver.myBusinessEmails(
          createContext(`${SESSION_COOKIE_NAME}=invalid-token`),
        ),
      ).rejects.toBeInstanceOf(UnauthorizedException);
    });
  });

  describe('myBusinessEmails', () => {
    it('should list only emails belonging to the authenticated business', async () => {
      const { business, context } = await createAuthenticatedContext();
      const anotherBusiness = await createBusinessFixture();

      await businessEmailService.add(business.id, {
        email: 'owner@example.com',
      });

      await businessEmailService.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      const result = await resolver.myBusinessEmails(context);

      expect(result).toHaveLength(1);
      expect(result[0].email).toBe('owner@example.com');
    });
  });

  describe('addBusinessEmail', () => {
    it('should associate the new email with the authenticated business', async () => {
      const { business, context } = await createAuthenticatedContext();

      const result = await resolver.addBusinessEmail(context, {
        email: 'owner@example.com',
      });

      expect(result.email).toBe('owner@example.com');

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: result.id },
      });

      expect(savedEmail?.userBusinessId).toBe(business.id);
    });
  });

  describe('deleteBusinessEmail', () => {
    it('should not delete an email belonging to another business', async () => {
      const { business, context } = await createAuthenticatedContext();
      const anotherBusiness = await createBusinessFixture();

      const email = await businessEmailService.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        resolver.deleteBusinessEmail(context, email.id),
      ).rejects.toMatchObject({
        status: 404,
      });

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: email.id },
        }),
      ).not.toBeNull();

      expect(business.id).not.toBe(anotherBusiness.id);
    });
  });
});
