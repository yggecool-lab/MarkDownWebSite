import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@md-learning/ui', '@md-learning/types'],
  output: process.env.NODE_ENV === 'production' ? 'standalone' : undefined,
};

export default nextConfig;
