import type { Metadata } from "next";
import Link from "next/link";
import { Container } from "@/components";
import { SiteFooter } from "@/components/navigation/SiteFooter";
import { SiteHeader } from "@/components/navigation/SiteHeader";
import { EmptyState } from "@/components/ui/EmptyState";

export const metadata: Metadata = { title: "Page Not Found" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      <SiteHeader />
      <main className="flex flex-1 items-center py-16">
        <Container className="max-w-2xl">
          <EmptyState
            title="We couldn't find that page"
            description="The link may be out of date, or the product may no longer be available."
            actionLabel="Browse Products"
            actionHref="/products"
          />
          <p className="mt-5 text-center text-sm text-slate-600">
            Need help?{" "}
            <Link
              href="/pages/contact"
              className="font-semibold text-teal-700 hover:text-teal-900"
            >
              Contact us
            </Link>
          </p>
        </Container>
      </main>
      <SiteFooter />
    </div>
  );
}
