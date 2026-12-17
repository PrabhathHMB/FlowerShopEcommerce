"use client";

import Link from "next/link";
import { Flower2, ShieldCheck, Sparkles, UserCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/app-providers";

export default function HomePage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
      <section className="rounded-3xl border border-border/80 bg-card p-8 shadow-xs sm:p-14">
        <div className="inline-flex items-center gap-2 rounded-full bg-secondary px-3.5 py-1 text-xs font-medium text-secondary-foreground">
          <Sparkles className="h-3.5 w-3.5" />
          <span>Sri Lanka&apos;s Luxury Floral Atelier</span>
        </div>

        <h1 className="mt-6 max-w-2xl font-serif text-4xl leading-tight font-medium tracking-tight text-foreground sm:text-5xl">
          Fresh seasonal blooms, thoughtfully arranged and delivered with care.
        </h1>

        <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-foreground">
          Welcome to Bloom &amp; Bliss. Manage your personal floral account, saved Sri Lankan
          delivery addresses, and preferences seamlessly.
        </p>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {isAuthenticated && user ? (
            <>
              <Link href="/account">
                <Button size="lg" className="gap-2">
                  <UserCheck className="h-4 w-4" />
                  <span>My Account ({user.firstName})</span>
                </Button>
              </Link>
              <Link href="/account/addresses">
                <Button variant="outline" size="lg">
                  Manage Saved Addresses
                </Button>
              </Link>
            </>
          ) : (
            <>
              <Link href="/register">
                <Button size="lg">Create Your Account</Button>
              </Link>
              <Link href="/login">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            </>
          )}
        </div>

        <div className="mt-12 grid gap-4 border-t border-border/70 pt-8 sm:grid-cols-3">
          <div className="rounded-2xl bg-background p-4">
            <Flower2 className="h-5 w-5 text-primary" />
            <h2 className="mt-2 text-sm font-medium">Hand-Tied Daily</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Curated stems prepared fresh in Sri Lanka for every occasion.
            </p>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <ShieldCheck className="h-5 w-5 text-primary" />
            <h2 className="mt-2 text-sm font-medium">Protected Accounts</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              In-memory session tokens with rotated HttpOnly refresh cookies.
            </p>
          </div>
          <div className="rounded-2xl bg-background p-4">
            <UserCheck className="h-5 w-5 text-primary" />
            <h2 className="mt-2 text-sm font-medium">Saved Recipients</h2>
            <p className="mt-1 text-xs text-muted-foreground">
              Store home, office, and gift recipient addresses across Sri Lanka.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
