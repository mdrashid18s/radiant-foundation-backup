"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { programmes, type Programme } from "@/content/programmes";
import { mapApiProgrammeToProgramme } from "@/lib/programmes-live";
import { ngoApi } from "@/lib/api-sdk";
import { ProgrammeSlugContent } from "@/app/programmes/[slug]/ProgrammeSlugContent";
import { PageHeader, Section } from "@/components/ui";
import { images } from "@/content/images";

function DynamicProgrammeInner() {
  const params = useSearchParams();
  const slug = (params.get("slug") || "").trim();

  const [programme, setProgramme] = useState<Programme | null>(() =>
    slug ? programmes.find((p) => p.slug === slug) ?? null : null,
  );
  const [siblings, setSiblings] = useState<Programme[]>(programmes);
  const [loading, setLoading] = useState<boolean>(Boolean(slug));
  const [fetchFailed, setFetchFailed] = useState<boolean>(false);

  useEffect(() => {
    let mounted = true;
    if (!slug) {
      return;
    }

    Promise.all([
      ngoApi.programs.handle({ action: "get", identifier: slug }),
      ngoApi.programs.handle({ action: "list", filters: { status: "active" } }),
    ])
      .then(([detailRes, listRes]) => {
        if (!mounted) return;
        if (detailRes.success && detailRes.data) {
          setProgramme(mapApiProgrammeToProgramme(detailRes.data as import("@/lib/api-sdk").ProgramItem));
        } else {
          const fallback = programmes.find((p) => p.slug === slug) ?? null;
          setProgramme(fallback);
          if (!fallback) setFetchFailed(true);
        }

        if (listRes.success && Array.isArray(listRes.data) && listRes.data.length > 0) {
          setSiblings((listRes.data as import("@/lib/api-sdk").ProgramItem[]).map(mapApiProgrammeToProgramme).filter((x) => x.slug !== slug).slice(0, 3));
        } else {
          setSiblings(programmes.filter((x) => x.slug !== slug).slice(0, 3));
        }
      })
      .catch(() => {
        if (!mounted) return;
        const fallback = programmes.find((p) => p.slug === slug) ?? null;
        setProgramme(fallback);
        if (!fallback) setFetchFailed(true);
      })
      .finally(() => {
        if (mounted) setLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [slug]);

  const notFound = !slug || fetchFailed;

  if (loading && !programme) {
    return (
      <Section>
        <div className="mx-auto max-w-2xl py-16 text-center">
          <div className="mx-auto h-10 w-10 animate-spin rounded-full border-4 border-navy/20 border-t-navy" />
          <p className="mt-4 text-sm font-medium text-body">Loading programme details...</p>
        </div>
      </Section>
    );
  }

  if (notFound || !programme) {
    return (
      <>
        <PageHeader
          eyebrow="Programmes"
          title="Programme not found"
          lead="The programme you are looking for could not be found or is no longer active."
          crumbs={[{ label: "Programmes", href: "/programmes" }, { label: "Not found" }]}
          image={images.communityMeeting}
          imageAlt="Community meeting in Darbhanga"
        />
        <Section>
          <div className="text-center">
            <Link href="/programmes" className="btn-primary">
              Explore all active programmes
            </Link>
          </div>
        </Section>
      </>
    );
  }

  return <ProgrammeSlugContent programme={programme} siblings={siblings} />;
}

export default function DynamicProgrammeViewPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-body">Loading programme...</div>}>
      <DynamicProgrammeInner />
    </Suspense>
  );
}
