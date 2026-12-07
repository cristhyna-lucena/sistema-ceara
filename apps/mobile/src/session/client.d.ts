import type { RequestOptions } from '@ciptea/api-client';
export class SessionError extends Error { constructor(message: string, status?: number); status: number; }
export function validateApiUrl(value: string, development?: boolean): string;
export function createSessionClient(options: {
  baseUrl: string;
  store: { get(): Promise<string | null>; set(value: string): Promise<void>; remove(): Promise<void> };
  fetch?: typeof globalThis.fetch;
  onSessionLost?: () => void;
  now?: () => number;
}): {
  request<T = unknown>(path: string, options?: RequestOptions): Promise<T>;
  publicRequest<T=unknown>(path:string,body?:unknown):Promise<T>;
  binary(path:string):Promise<{bytes:Uint8Array;mime:string}>;
  login(email: string,password: string): Promise<void>;
  restore(): Promise<boolean>;
  logout(): Promise<void>;
  clear(): Promise<void>;
};
