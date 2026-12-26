// Hai module nằm ngoài frontend, nối bằng alias trong vite.config.ts
declare module '@demo/api' {
  export const app: { fetch(request: unknown, env: unknown): Response | Promise<Response> };
}
declare module '@demo/data' {
  type Call = (method: string, url: string, body?: unknown) => Promise<unknown>;
  export const PASSWORD: string;
  export function seedData(client: (username?: string) => Promise<Call>, db: unknown): Promise<void>;
}
