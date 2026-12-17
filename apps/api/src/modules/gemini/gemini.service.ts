import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { GoogleGenAI } from '@google/genai';
import { temporary_delay } from './gemini.delay.js';




@Injectable()
export class GeminiService {
  async generateResponse(
    prompt: string,
    traceId: string = randomUUID(),
  ): Promise<string> {
    const generationStartedAt = Date.now();

    console.log(`[Gemini][${traceId}] Generation started`);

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
      throw new InternalServerErrorException(
        'Gemini model is not configured',
      );
    }

    const ai = new GoogleGenAI({ apiKey });

    console.log(`[Gemini][${traceId}] Temporary 5-second delay started`);

    const delayStartedAt = Date.now();
    await temporary_delay();

    console.log(
      `[Gemini][${traceId}] Temporary delay completed in ${Date.now() - delayStartedAt}ms`,
    );

    const apiStartedAt = Date.now();

    console.log(
      `[Gemini][${traceId}] API request started (model=${model}, promptLength=${normalizedPrompt.length})`,
    );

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

    console.log(
      `[Gemini][${traceId}] API response received in ${Date.now() - apiStartedAt}ms`,
    );

    const response = interaction.output_text?.trim();

    if (!response) {
      throw new InternalServerErrorException(
        'Gemini returned an empty response',
      );
    }

    console.log(
      `[Gemini][${traceId}] Generation completed in ${Date.now() - generationStartedAt}ms`,
    );

    return response;
  }
}
