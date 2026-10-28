import type { Metadata } from "next";
import { site } from "@/config/site";
import { GetInvolvedPageContent } from "./GetInvolvedPageContent";

export const metadata: Metadata = {
  title: "Get involved",
  description: `Volunteer, partner or fund ${site.name} through CSR.`,
};

export default function GetInvolvedPage() {
  return <GetInvolvedPageContent />;
}
