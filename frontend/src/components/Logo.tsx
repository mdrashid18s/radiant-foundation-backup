import Image from "next/image";
import Link from "next/link";
import { site } from "@/config/site";
import logo from "@/assets/logo.png";

export function Logo({ inverted = false }: { inverted?: boolean }) {
  return (
    <Link href="/" className="flex items-center gap-1.5 xs:gap-2 sm:gap-3 shrink-0" aria-label={`${site.name}, home`}>
      {/* The mark has black text and rules, so on dark backgrounds it sits on a white tile. */}
      <span className={`shrink-0 ${inverted ? "rounded-xl bg-white p-1" : ""}`}>
        <Image
          src={logo}
          alt=""
          className={`object-contain ${inverted ? "h-8 w-8 sm:h-11 sm:w-11" : "h-8 w-8 xs:h-9 xs:w-9 sm:h-12 sm:w-12 lg:h-14 lg:w-14"}`}
          priority={!inverted}
        />
      </span>
      <span className="min-w-0">
        <span className={`block text-[15px] xs:text-base sm:text-lg lg:text-xl leading-tight font-bold tracking-tight ${inverted ? "text-white" : "text-navy"}`}>
          {site.shortName}
        </span>
        {/* Long legal subtitle: small caps, balanced over two lines. */}
        <span
          className={`mt-0.5 block max-w-[110px] xs:max-w-[135px] sm:max-w-[175px] text-[6.5px] xs:text-[7.5px] sm:text-[8.5px] leading-[1.25] font-semibold tracking-wider uppercase ${inverted ? "text-gold-light" : "text-gold-dark"}`}
        >
          {site.logoSubtitle}
        </span>
      </span>
    </Link>
  );
}
