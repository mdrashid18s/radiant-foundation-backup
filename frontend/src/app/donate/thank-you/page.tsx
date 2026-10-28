import type { Metadata } from "next";
import { ThankYouPageContent } from "./ThankYouPageContent";

export const metadata: Metadata = {
  title: "Thank you",
  robots: { index: false },
};

export default function ThankYouPage() {
  return <ThankYouPageContent />;
}
