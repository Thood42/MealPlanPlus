/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath: '/MealPlanPlus',
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: '**',
      },
    ],
  },
  experimental: {
    serverComponentsExternalPackages: ['cheerio'],
  },
};

module.exports = nextConfig;
