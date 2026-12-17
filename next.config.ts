/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Browsers keep the images/videos for a year, so repeat visits don't download them again.
  // :path+ means files INSIDE these folders only. (:path* would also match the /works page itself
  // and make browsers keep an old copy of the page forever.)
  // If you replace a file, give it a NEW name.
  async headers() {
    return ['/works/:path+', '/home/:path+'].map((source) => ({
      source,
      headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
    }))
  },
}

export default nextConfig