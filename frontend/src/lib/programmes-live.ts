import type { StaticImageData } from "next/image";
import { images } from "@/content/images";
import { programmes, type Programme } from "@/content/programmes";
import type { ProgramItem } from "@/lib/api-sdk";

export const STATIC_PROGRAMME_SLUGS = new Set(programmes.map((p) => p.slug));

/**
 * Static export pre-generates `/programmes/<slug>` for the built-in 4 programmes.
 * Any programme added dynamically via Admin uses the query-param route `/programmes/view?slug=...`.
 */
export function getProgrammeHref(slug: string): string {
  const clean = (slug || "").trim();
  if (!clean) return "/programmes";
  return STATIC_PROGRAMME_SLUGS.has(clean)
    ? `/programmes/${clean}`
    : `/programmes/view?slug=${encodeURIComponent(clean)}`;
}

function resolveProgrammeImage(
  keyOrUrl: string | null | undefined,
  fallback: StaticImageData | string,
): StaticImageData | string {
  if (keyOrUrl) {
    if (Object.prototype.hasOwnProperty.call(images, keyOrUrl)) {
      return images[keyOrUrl as keyof typeof images];
    }
    if (/^(\/|https?:\/\/)/i.test(keyOrUrl)) {
      return keyOrUrl;
    }
  }
  return fallback;
}

/**
 * Map a backend API `ProgramItem` onto the frontend `Programme` view contract,
 * gracefully inheriting local imagery and defaults where optional JSON arrays are empty.
 */
export function mapApiProgrammeToProgramme(raw: ProgramItem): Programme {
  const localMatch = programmes.find((lp) => lp.slug === raw.slug);
  const coverImage = resolveProgrammeImage(raw.image, localMatch?.image ?? images.education);
  const imageAlt = raw.image_alt || localMatch?.imageAlt || raw.title;

  const rawGallery = Array.isArray(raw.gallery) && raw.gallery.length > 0 ? raw.gallery : null;
  const gallery = rawGallery
    ? rawGallery.map((g) => ({
        src: resolveProgrammeImage(typeof g.src === "string" ? g.src : undefined, images.education),
        alt: g.alt || imageAlt,
      }))
    : localMatch?.gallery ?? [{ src: coverImage, alt: imageAlt }];

  const facts =
    Array.isArray(raw.facts) && raw.facts.length > 0
      ? raw.facts
      : localMatch?.facts ?? [];

  const approach =
    Array.isArray(raw.approach) && raw.approach.length > 0
      ? raw.approach
      : localMatch?.approach ?? [
          {
            title: "Community-led implementation",
            text: raw.summary,
          },
        ];

  const giftExamples =
    Array.isArray(raw.gift_examples) && raw.gift_examples.length > 0
      ? raw.gift_examples
      : localMatch?.giftExamples ?? [
          { amount: 1000, covers: `Supports direct field work under ${raw.title}` },
          { amount: 2500, covers: `Provides essential kit & materials for ${raw.title}` },
          { amount: 6000, covers: `Sustains monthly outreach under ${raw.title}` },
        ];

  const story =
    raw.story && raw.story.quote
      ? raw.story
      : localMatch?.story ?? {
          name: "Community Member",
          place: raw.where_location || "Darbhanga, Bihar",
          quote: raw.summary,
        };

  return {
    slug: raw.slug,
    title: raw.title,
    tagline: raw.tagline,
    summary: raw.summary,
    problem: raw.problem || localMatch?.problem || raw.summary,
    approach,
    where: raw.where_location || localMatch?.where || "Darbhanga, Bihar",
    since: raw.since_year || localMatch?.since || String(new Date().getFullYear()),
    image: coverImage,
    imageAlt,
    gallery,
    facts,
    giftExamples,
    story,
  };
}
