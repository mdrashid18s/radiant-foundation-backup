"use client";

import { useState } from "react";

// Exclusive <details> accordion: opening one FAQ automatically closes any other open item.
export function Faq({ items }: { items: { q: string; a: string }[] }) {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((i) => ({ "@type": "Question", name: i.q, acceptedAnswer: { "@type": "Answer", text: i.a } })),
  };

  return (
    <div className="divide-y divide-rule border-y border-rule">
      {items.map((item, idx) => (
        <details key={item.q} open={openIndex === idx} className="group py-5">
          <summary
            onClick={(e) => {
              e.preventDefault();
              setOpenIndex((prev) => (prev === idx ? null : idx));
            }}
            className="flex cursor-pointer list-none items-center justify-between gap-4 text-base font-medium text-navy sm:gap-6 sm:text-lg [&::-webkit-details-marker]:hidden"
          >
            {item.q}
            <span aria-hidden="true" className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-rule text-gold-dark transition-transform duration-200 group-open:rotate-45">
              +
            </span>
          </summary>
          <p className="mt-3 max-w-[68ch] pr-10 text-[15px] sm:pr-12 sm:text-base">{item.a}</p>
        </details>
      ))}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
    </div>
  );
}
