/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Allow using localhost images or other sources if needed
  images: {
    unoptimized: true,
  },
}

module.exports = nextConfig
