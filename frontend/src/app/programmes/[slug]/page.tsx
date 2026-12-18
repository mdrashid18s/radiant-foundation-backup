import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getProgramme, programmes } from "@/content/programmes";
import { ProgrammeSlugContent } from "./ProgrammeSlugContent";

export const dynamicParams = false;

export function generateStaticParams() {
  return programmes.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/programmes/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = getProgramme(slug);
  return p ? { title: p.title, description: p.summary, openGraph: { images: [typeof p.image === "string" ? p.image : p.image.src] } } : {};
}

export default async function ProgrammePage({ params }: PageProps<"/programmes/[slug]">) {
  const { slug } = await params;
  const p = getProgramme(slug);
  if (!p) notFound();

  return <ProgrammeSlugContent programme={p} />;
}
