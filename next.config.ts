import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  outputFileTracingIncludes: {
    '/admin/tax-certificates': ['./assets/certificate/**/*'],
    '/api/**/*': ['./assets/certificate/**/*'],
  },
};

export default nextConfig;
