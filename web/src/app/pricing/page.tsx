import type { Metadata } from "next";

import { Header } from "../landing/components/Header";
import { FooterSection } from "../landing/sections/FooterSection";
import { PricingPage } from "./PricingPage";

export const metadata: Metadata = {
  title: "Pricing | Swift Help",
  description:
    "What Swift HELP costs for patients, healthcare professionals and organizations, in your own currency, with the commission shown in full.",
};

export default function PricingRoute() {
  return (
    <div className="w-full overflow-x-hidden bg-white text-slate-900">
      <div className="[zoom:0.92] max-[1320px]:[zoom:1]">
        <Header />
      </div>
      <PricingPage />
      <div className="[zoom:0.92] max-[1320px]:[zoom:1]">
        <FooterSection />
      </div>
    </div>
  );
}
