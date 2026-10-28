import type { Metadata } from "next";
import { site } from "@/config/site";
import { DonatePageContent } from "./DonatePageContent";

export const metadata: Metadata = {
  title: "Donate",
  description: `Donate to ${site.name}. Make an impact today and receive an official donation receipt.`,
};

export default function DonatePage() {
  return <DonatePageContent />;
}
