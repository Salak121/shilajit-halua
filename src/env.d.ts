/// <reference types="astro/client" />
/// <reference types="@sanity/astro/module" />

interface ImportMetaEnv {
  readonly PUBLIC_ORDER_ACCESS_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

interface OrderRateLimiter {
  limit(options: { key: string }): Promise<{ success: boolean }>;
}

interface CloudflareEnv {
  SANITY_WRITE_TOKEN?: string;
  ORDER_ENCRYPTION_KEY?: string;
  ORDER_RATE_LIMITER: OrderRateLimiter;
}

declare module 'cloudflare:workers' {
  export const env: CloudflareEnv;
}

declare module '*.css?raw' {
  const content: string;
  export default content;
}

interface Window {
  dataLayer?: unknown[];
}
