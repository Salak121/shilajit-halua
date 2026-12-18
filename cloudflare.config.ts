import { bindings, defineConfig } from 'cf/config';

export default defineConfig({
  worker: {
    name: 'shilajit-halua',
    compatibilityDate: '2026-12-18',
    compatibilityFlags: ['nodejs_compat'],
    cache: {
      enabled: true,
    },
    observability: {
      enabled: true,
    },
    env: {
      SANITY_WRITE_TOKEN: bindings.secret(),
      ORDER_ENCRYPTION_KEY: bindings.secret(),
      ORDER_RATE_LIMITER: bindings.rateLimit({
        namespace: '20261218',
        simple: {
          limit: 10,
          period: 60,
        },
      }),
    },
  },
});
