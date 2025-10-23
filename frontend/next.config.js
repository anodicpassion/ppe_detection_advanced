/** @type {import('next').NextConfig} */
const nextConfig = {
  // Disable strict mode in dev to avoid double-invoked effects that can
  // cause extra Socket.IO connect/disconnect noise
  reactStrictMode: false,
};

module.exports = nextConfig;

