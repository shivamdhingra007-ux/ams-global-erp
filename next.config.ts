import type { NextConfig } from 'next';

const config: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  serverExternalPackages: ['@prisma/client', 'bcryptjs'],
  experimental: {
    // Payroll figures must never be served from a stale cache.
    staleTimes: { dynamic: 0, static: 30 },
  },
};

export default config;
