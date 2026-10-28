import type { Metadata } from "next";
import { site } from "@/config/site";
import { TransparencyPageContent } from "./TransparencyPageContent";

export const metadata: Metadata = {
  title: "Transparency",
  description: `Registrations, annual reports and audited financial statements of ${site.name}.`,
};

export default function TransparencyPage() {
  return <TransparencyPageContent />;
}
