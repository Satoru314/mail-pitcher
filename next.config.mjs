/** @type {import('next').NextConfig} */
const nextConfig = {
  // Dockerイメージを小さくするための自己完結ビルド出力
  output: 'standalone',
};

export default nextConfig;
