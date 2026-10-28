import type { Metadata } from "next";
import { ProgrammesPageContent } from "./ProgrammesPageContent";

export const metadata: Metadata = {
  title: "Programmes",
  description: "Our programmes in education, health, women's livelihoods and the environment across 120 villages of Darbhanga, Bihar.",
};

export default function ProgrammesPage() {
  return <ProgrammesPageContent />;
}
