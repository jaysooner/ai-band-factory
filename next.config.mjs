/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // Album art and portraits come from short-lived OpenRouter URLs or data: URLs, so they are shown as-is.
    unoptimized: true,
  },
}

export default nextConfig
