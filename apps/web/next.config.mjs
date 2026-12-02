/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  transpilePackages: [
    "@busride/ui",
    "@busride/api-client",
    "@busride/mocks",
    "@busride/i18n",
    "@busride/config",
  ],
};

export default nextConfig;
