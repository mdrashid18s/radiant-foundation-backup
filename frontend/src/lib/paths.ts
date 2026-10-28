// Next.js adds the base path (/ngo) to <Link>, router and next/image
// automatically, but not to fetch() calls or plain <a> links to files.
export const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export const withBase = (path: string) => `${basePath}${path}`;
