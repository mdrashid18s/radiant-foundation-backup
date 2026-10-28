import type { Metadata } from "next";
import { site } from "@/config/site";
import { ContactPageContent } from "./ContactPageContent";

export const metadata: Metadata = {
  title: "Contact",
  description: `Office address, phone, email and WhatsApp for ${site.name}.`,
};

export default function ContactPage() {
  return <ContactPageContent />;
}
