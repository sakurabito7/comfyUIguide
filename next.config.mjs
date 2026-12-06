/** @type {import('next').NextConfig} */
const nextConfig = {
  // 静的サイト出力。`npm run build` で out/ に全ページを書き出す。
  output: 'export',
  // 静的出力では next/image の最適化サーバーを使えないため無効化する。
  images: { unoptimized: true },
  // 図中のSVGリンクは /topics/{slug} 形式に統一しているため trailingSlash は付けない。
  trailingSlash: false,
  reactStrictMode: true,
};

export default nextConfig;
