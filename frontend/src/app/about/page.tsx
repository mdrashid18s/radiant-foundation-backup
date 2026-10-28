import type { Metadata } from "next";
import { site } from "@/config/site";
import { AboutPageContent } from "./AboutPageContent";

export const metadata: Metadata = {
  title: "About us",
  description: `Who we are, why ${site.name} exists, and the people who run it.`,
};

export default function AboutPage() {
  return <AboutPageContent />;
}
