/** @type {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // Hostinger runs `npm run build` then `npm start`; a standalone build keeps the upload small.
  output: "standalone",
};
export default nextConfig;
