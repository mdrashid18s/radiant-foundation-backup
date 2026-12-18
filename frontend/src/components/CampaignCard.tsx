import Image from "next/image";
import Link from "next/link";
import { campaign } from "@/content/organisation";
import { formatINR } from "@/lib/donation";
import { stashDonationPreset } from "@/lib/completed-donation";
import { ArrowIcon } from "@/components/icons";
import { useLanguage } from "@/context/LanguageContext";

export function CampaignCard({ compact = false }: { compact?: boolean }) {
  const { lang, t } = useLanguage();
  const pct = Math.min(100, Math.round((campaign.raised / campaign.goal) * 100));

  const title = lang === "hi" ? "बैक टू स्कूल 2026 अभियान" : campaign.title;
  const text = lang === "hi" 
    ? "हमारे केंद्रों के 500 बच्चों को नए सत्र शुरू होने से पहले स्कूल किट की आवश्यकता है: यूनिफॉर्म, जूते, बैग और किताबें।"
    : campaign.text;
  const endsOn = lang === "hi" ? "31 अक्टूबर 2026" : campaign.endsOn;

  return (
    <article className="card card-hover overflow-hidden">
      {!compact && (
        <div className="relative aspect-[16/9]">
          <Image src={campaign.image} alt="Children in school uniform waving at the camera" fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" placeholder="blur" />
          <span className="absolute top-4 left-4 rounded-3xl bg-navy px-3 py-1 text-xs font-semibold tracking-wider text-gold-light uppercase">
            {t.campaignLiveBadge}
          </span>
        </div>
      )}
      <div className="p-5 sm:p-8">
        <h3 className="text-xl sm:text-2xl">{title}</h3>
        <p className="mt-2 text-[15px] leading-6 sm:leading-7">{text}</p>

        <div className="mt-6">
          <div className="flex items-baseline justify-between gap-4">
            <p className="text-2xl sm:text-3xl text-navy">{formatINR(campaign.raised)}</p>
            <p className="text-sm">{lang === "hi" ? `में से ${formatINR(campaign.goal)}` : `of ${formatINR(campaign.goal)}`}</p>
          </div>
          <div
            className="mt-3 h-2.5 overflow-hidden rounded-full bg-pearl"
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-label={`${pct}% of goal raised`}
          >
            <div className="h-full rounded-full bg-gradient-to-r from-gold to-gold-light" style={{ width: `${pct}%` }} />
          </div>
          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-xs sm:text-sm">
            <span><strong className="text-navy">{pct}%</strong> {t.campaignFunded}</span>
            <span><strong className="text-navy">{campaign.donors.toLocaleString(lang === "hi" ? "hi-IN" : "en-IN")}</strong> {t.campaignDonors}</span>
            <span>{t.campaignEndsOn} {endsOn}</span>
          </div>
        </div>

        {!compact && (
          <Link
            href={`/donate?programme=${campaign.designation}`}
            onClick={() => stashDonationPreset(2500)}
            className="btn-primary mt-7 w-full"
          >
            {t.campaignGiveKitBtn} <ArrowIcon />
          </Link>
        )}
      </div>
    </article>
  );
}
