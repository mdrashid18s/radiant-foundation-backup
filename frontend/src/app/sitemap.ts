import type { MetadataRoute } from "next";
import { site } from "@/config/site";
import { programmes } from "@/content/programmes";

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "",
    "/about",
    "/programmes",
    ...programmes.map((p) => `/programmes/${p.slug}`),
    "/get-involved",
    "/transparency",
    "/donate",
    "/contact",
    "/privacy-policy",
    "/terms",
    "/refund-policy",
  ];
  return paths.map((p) => ({ url: `${site.url}${p}/`, lastModified: new Date() }));
}
