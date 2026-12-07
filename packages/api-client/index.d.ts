export type RequestOptions = { method?: string; body?: unknown; multipart?: boolean; key?: string };
export function createEvidenceActions<T extends {links?:{kind:string;evidenceFileId?:string|null;status:string}[]}>(client:{request<R=unknown>(path:string,options?:RequestOptions):Promise<R>}):{attach(id:string,kind:string,fileId:string):Promise<T>};
export function createApiTransport(options: {
  baseUrl: string; fetch?: typeof globalThis.fetch;
  headers?: (method: string) => Record<string, string> | Promise<Record<string, string>>;
  credentials?: 'include' | 'omit' | 'same-origin';
}): (path: string, options?: RequestOptions) => Promise<Response>;
