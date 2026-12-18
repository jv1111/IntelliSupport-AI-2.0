import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { prisma } from './infrastructure/test-database.js';
import { createBusinessFixture } from './infrastructure/test-fixtures.js';
import { BusinessEmailService } from '../src/modules/business-email/business-email.service.js';

describe('BusinessEmailService', () => {
  const service = new BusinessEmailService(prisma);

  describe('add', () => {
    it('should create a pending email for the authenticated business', async () => {
      const business = await createBusinessFixture();

      const result = await service.add(business.id, {
        email: '  Owner@Example.com  ',
      });

      expect(result).toMatchObject({
        email: 'Owner@Example.com',
        isPrimary: false,
        verifiedAt: null,
      });

      const savedEmail = await prisma.businessEmail.findUnique({
        where: { id: result.id },
      });

      expect(savedEmail).toMatchObject({
        userBusinessId: business.id,
        email: 'Owner@Example.com',
        normalizedEmail: 'owner@example.com',
        isPrimary: false,
        verifiedAt: null,
        verificationAttempts: 0,
      });
    });

    it('should reject an invalid email address', async () => {
      const business = await createBusinessFixture();

      await expect(
        service.add(business.id, { email: 'invalid-email' }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an email address longer than 254 characters', async () => {
      const business = await createBusinessFixture();
      const email = `${'a'.repeat(245)}@example.com`;

      await expect(service.add(business.id, { email })).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should reject duplicate normalized email addresses', async () => {
      const business = await createBusinessFixture();

      await service.add(business.id, {
        email: 'owner@example.com',
      });

      await expect(
        service.add(business.id, {
          email: 'OWNER@EXAMPLE.COM',
        }),
      ).rejects.toBeInstanceOf(ConflictException);

      expect(
        await prisma.businessEmail.count({
          where: { userBusinessId: business.id },
        }),
      ).toBe(1);
    });

    it('should enforce the three-email account limit', async () => {
      const business = await createBusinessFixture();

      await service.add(business.id, { email: 'one@example.com' });
      await service.add(business.id, { email: 'two@example.com' });
      await service.add(business.id, { email: 'three@example.com' });

      await expect(
        service.add(business.id, { email: 'four@example.com' }),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.businessEmail.count({
          where: { userBusinessId: business.id },
        }),
      ).toBe(3);
    });
  });

  describe('findByOwner', () => {
    it('should return only emails belonging to the requested business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      await service.add(business.id, { email: 'first@example.com' });
      await service.add(business.id, { email: 'second@example.com' });
      await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      const result = await service.findByOwner(business.id);

      expect(result).toHaveLength(2);
      expect(result.map((email) => email.email)).toEqual([
        'first@example.com',
        'second@example.com',
      ]);
    });

    it('should order primary and verified emails before pending emails', async () => {
      const business = await createBusinessFixture();

      const pending = await service.add(business.id, {
        email: 'pending@example.com',
      });
      const verified = await service.add(business.id, {
        email: 'verified@example.com',
      });
      const primary = await service.add(business.id, {
        email: 'primary@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: verified.id },
        data: { verifiedAt: new Date() },
      });

      await prisma.businessEmail.update({
        where: { id: primary.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      const result = await service.findByOwner(business.id);

      expect(result.map((email) => email.id)).toEqual([
        primary.id,
        verified.id,
        pending.id,
      ]);
    });
  });

  describe('setPrimary', () => {
    it('should make a verified email primary and unset the previous primary', async () => {
      const business = await createBusinessFixture();

      const currentPrimary = await service.add(business.id, {
        email: 'current@example.com',
      });
      const nextPrimary = await service.add(business.id, {
        email: 'next@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: currentPrimary.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      await prisma.businessEmail.update({
        where: { id: nextPrimary.id },
        data: { verifiedAt: new Date() },
      });

      const result = await service.setPrimary(business.id, nextPrimary.id);

      expect(result).toMatchObject({
        id: nextPrimary.id,
        isPrimary: true,
      });

      const savedEmails = await prisma.businessEmail.findMany({
        where: { userBusinessId: business.id },
      });

      expect(savedEmails.filter((email) => email.isPrimary)).toHaveLength(1);
      expect(
        savedEmails.find((email) => email.id === currentPrimary.id)?.isPrimary,
      ).toBe(false);
    });

    it('should reject an unverified email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'pending@example.com',
      });

      await expect(
        service.setPrimary(business.id, email.id),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should reject an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.setPrimary(business.id, email.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('delete', () => {
    it('should delete an owned non-primary email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'remove@example.com',
      });

      await expect(service.delete(business.id, email.id)).resolves.toBe(true);

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: email.id },
        }),
      ).toBeNull();
    });

    it('should prevent deletion of the primary email', async () => {
      const business = await createBusinessFixture();
      const email = await service.add(business.id, {
        email: 'primary@example.com',
      });

      await prisma.businessEmail.update({
        where: { id: email.id },
        data: {
          verifiedAt: new Date(),
          isPrimary: true,
        },
      });

      await expect(
        service.delete(business.id, email.id),
      ).rejects.toBeInstanceOf(BadRequestException);

      expect(
        await prisma.businessEmail.findUnique({
          where: { id: email.id },
        }),
      ).not.toBeNull();
    });

    it('should reject deletion of an email belonging to another business', async () => {
      const business = await createBusinessFixture();
      const anotherBusiness = await createBusinessFixture();

      const email = await service.add(anotherBusiness.id, {
        email: 'another@example.com',
      });

      await expect(
        service.delete(business.id, email.id),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });
});
