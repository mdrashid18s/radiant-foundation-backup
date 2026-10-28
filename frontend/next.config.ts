import type { NextConfig } from "next";

// The site is hosted as static files at https://areezsoftware.com/ngo/.
// Change BASE_PATH if it moves (use "" for a domain root).
const BASE_PATH = "/ngo";

const nextConfig: NextConfig = {
  output: "export", // `npm run build` writes plain HTML/CSS/JS to ./out
  basePath: BASE_PATH,
  trailingSlash: true, // /ngo/about/ -> about/index.html, which Apache/LiteSpeed serve natively
  images: { unoptimized: true }, // no image server on static hosting; photos are pre-compressed
  env: { NEXT_PUBLIC_BASE_PATH: BASE_PATH },
};

export default nextConfig;
