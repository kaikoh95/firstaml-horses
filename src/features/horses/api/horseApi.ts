import { decodeDirectory, decodeHorse } from './horseMapper.ts';
import { type Horse } from '../model/horse.ts';
import { type JsonObject } from '../../../lib/json.ts';

export class ApiError extends Error {
  uncertainWrite: boolean;
  status?: number;
  constructor(message: string, uncertainWrite = false, status?: number) {
    super(message);
    this.name = 'ApiError';
    this.uncertainWrite = uncertainWrite;
    this.status = status;
  }
}

export function createHorseApi(base = '/api', timeoutMs = 10000) {
  async function request(
    path: string,
    method = 'GET',
    body?: JsonObject,
    signal?: AbortSignal,
  ): Promise<unknown> {
    const timeout = AbortSignal.timeout(timeoutMs);
    try {
      const response = await fetch(base.replace(/\/$/, '') + path, {
        method,
        headers: {
          Accept: 'application/json',
          ...(body ? { 'Content-Type': 'application/json' } : {}),
        },
        ...(body ? { body: JSON.stringify(body) } : {}),
        signal: signal ? AbortSignal.any([signal, timeout]) : timeout,
      });
      if (!response.ok) {
        if (response.status === 404)
          throw new ApiError('This animal could not be found. Refresh the list.', false, 404);
        throw new ApiError(
          response.status >= 500
            ? 'The API is unavailable. Please try again.'
            : `The API could not accept this request (${response.status}). Check the fields and try again.`,
          method !== 'GET' && response.status >= 500,
          response.status,
        );
      }
      try {
        return await response.json();
      } catch {
        throw new ApiError('The API returned an unreadable response.', method !== 'GET');
      }
    } catch (error) {
      if (signal?.aborted) throw error;
      if (error instanceof ApiError) throw error;
      throw new ApiError(
        timeout.aborted
          ? 'The API took too long to respond. Your work is still here.'
          : 'Could not reach the API. Check it is running, then try again.',
        method !== 'GET',
      );
    }
  }

  return {
    list: async (signal?: AbortSignal) =>
      decodeDirectory(await request('/horse', 'GET', undefined, signal)),
    get: async (id: string, signal?: AbortSignal): Promise<Horse> => {
      const horse = decodeHorse(
        await request('/horse/' + encodeURIComponent(id), 'GET', undefined, signal),
      );
      if (horse.id !== id)
        throw new ApiError('The API returned a different animal. Refresh and try again.');
      return horse;
    },
    create: async (payload: JsonObject): Promise<string> => {
      const id = await request('/horse', 'PUT', payload);
      if (typeof id !== 'string' || !id.trim())
        throw new ApiError('The API did not confirm the new animal ID.', true);
      return id;
    },
    update: async (id: string, payload: JsonObject): Promise<Horse> => {
      const response = await request('/horse/' + encodeURIComponent(id), 'PUT', payload);
      let horse: Horse;
      try {
        horse = decodeHorse(response);
      } catch (error) {
        throw new ApiError(
          error instanceof Error ? error.message : 'The saved record could not be decoded.',
          true,
        );
      }
      if (horse.id !== id)
        throw new ApiError(
          'The API returned a different animal after saving. Refresh the list before retrying.',
          true,
        );
      return horse;
    },
  };
}

export type HorseApi = ReturnType<typeof createHorseApi>;
