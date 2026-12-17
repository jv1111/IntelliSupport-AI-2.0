import {
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { GeminiService } from '../src/modules/gemini/gemini.service.js';

const { createInteraction } = vi.hoisted(() => ({
  createInteraction: vi.fn(),
}));

vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = {
      create: createInteraction,
    };
  },
}));

const service = new GeminiService();

const originalApiKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_MODEL;

describe('GeminiService', () => {
  beforeEach(() => {
    createInteraction.mockReset();
    process.env.GEMINI_API_KEY = 'test-api-key';
    process.env.GEMINI_MODEL = 'gemini-3.5-flash';
  });

  afterEach(() => {
    if (originalModel === undefined) {
      delete process.env.GEMINI_MODEL;
    } else {
      process.env.GEMINI_MODEL = originalModel;
    }

    if (originalApiKey === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalApiKey;
    }
  });

  it('should generate a response using Gemini 3.5 Flash', async () => {
    createInteraction.mockResolvedValue({
      output_text: '  Gemini response  ',
    });

    await expect(service.generateResponse('  Explain this  ')).resolves.toBe(
      'Gemini response',
    );

    expect(createInteraction).toHaveBeenCalledWith({
      model: 'gemini-3.5-flash',
      input: 'Explain this',
      store: false,
    });
  });

  it('should reject an empty prompt', async () => {
    await expect(service.generateResponse('   ')).rejects.toBeInstanceOf(
      BadRequestException,
    );

    expect(createInteraction).not.toHaveBeenCalled();
  });

  it('should reject requests without a Gemini API key', async () => {
    delete process.env.GEMINI_API_KEY;

    await expect(service.generateResponse('Hello')).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );

    expect(createInteraction).not.toHaveBeenCalled();
  });

  it('should reject an empty Gemini response', async () => {
    createInteraction.mockResolvedValue({
      output_text: '',
    });

    await expect(service.generateResponse('Hello')).rejects.toBeInstanceOf(
      InternalServerErrorException,
    );
  });
});
