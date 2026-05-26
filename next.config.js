/** @type {import('next').NextConfig} */
const nextConfig = {
  typescript: {
    // Amplify function imports ($amplify/env/*) only resolve during Amplify's CI/CD build
    ignoreBuildErrors: true,
  },
}

module.exports = nextConfig
