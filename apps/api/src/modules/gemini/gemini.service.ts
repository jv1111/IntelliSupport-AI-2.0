import {
  BadRequestException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { GoogleGenAI } from '@google/genai';

@Injectable()
export class GeminiService {
  async generateResponse(prompt: string): Promise<string> {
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

    const interaction = await ai.interactions.create({
      model,
      input: normalizedPrompt,
      store: false,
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
