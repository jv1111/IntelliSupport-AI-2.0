import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { temporary_delay } from '../../common/temporary-delay.js';

@Injectable()
export class GeminiService {
  async generateResponse(
    prompt: string,
    traceId: string = randomUUID(),
  ): Promise<string> {
    const generationStartedAt = Date.now();

    const normalizedPrompt = prompt.trim();

    if (!normalizedPrompt) {
      throw new BadRequestException('Prompt cannot be empty');
    }

    const apiKey = process.env.GEMINI_API_KEY?.trim();

    if (!apiKey) {
      throw new InternalServerErrorException(
        'Gemini API key is not configured',
      );
    }

    const model = process.env.GEMINI_MODEL?.trim();

    if (!model) {
      throw new InternalServerErrorException('Gemini model is not configured');
    }

    const ai = new GoogleGenAI({ apiKey });

    const delayStartedAt = Date.now();
    await temporary_delay();

    const apiStartedAt = Date.now();

    const interaction = await ai.interactions
      .create({
        model,
        input: normalizedPrompt,
        store: false,
      })
      .catch((error: unknown) => {
        console.error(
          `[Gemini][${traceId}] API request failed after ${Date.now() - apiStartedAt}ms`,
          error,
        );

        throw error;
      });

    const response = interaction.output_text?.trim();

    if (!response) {
      throw new InternalServerErrorException(
        'Gemini returned an empty response',
      );
    }

    return response;
  }
}
