import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import AncillaryContent from "@/app/components/ancillary/AncillaryContent";
import ContentSkeleton from "@/app/components/skeletons/ContentSkeleton";
import { getStoreName } from "@/app/utils/branding";

export const metadata: Metadata = {
  title: `Shipping & Returns - ${getStoreName()}`,
  description: "Learn about our shipping options, delivery times, return policy, and how to process returns for your products.",
}

export default function ShippingAndReturnsPage() {
  const pageTitle = "Shipping & Returns";

  return (
    <main className="h-full w-full">
      <div className="container mx-auto max-w-[1276px]">
        <div className="flex flex-col items-start w-full px-4 md:px-6 py-12 md:py-16 lg:py-24">
          <div className="flex flex-col items-start gap-5 mb-16 w-full">
            <nav aria-label="Breadcrumb" className="text-sm text-[var(--color-secondary-500)]">
              <ol className="flex items-center gap-2">
                <li><Link href="/" className="hover:underline">Home</Link></li>
                <li className="opacity-60">/</li>
                <li><Link href="/shipping-returns" className="hover:underline">Shipping & Returns</Link></li>
              </ol>
            </nav>
            <h1 className="text-4xl font-semibold tracking-tight">{pageTitle}</h1>
          </div>

          <section className="w-full">
            <Suspense fallback={<ContentSkeleton />}>
              <AncillaryContent slug="shipping-returns" />
            </Suspense>
          </section>
        </div>
      </div>
    </main>
  );
}
