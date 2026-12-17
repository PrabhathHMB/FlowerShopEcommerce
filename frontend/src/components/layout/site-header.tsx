"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { Flower2, LogOut, MapPin, Shield, User as UserIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/components/providers/app-providers";

export function SiteHeader() {
  const { user, isAuthenticated, isLoading, logout } = useAuth();
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push("/login");
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-full bg-secondary text-primary">
            <Flower2 className="h-5 w-5" />
          </span>
          <span className="font-serif text-xl font-medium tracking-tight text-foreground">
            Bloom &amp; Bliss
          </span>
        </Link>

        <nav className="flex items-center gap-2 sm:gap-3">
          {isLoading ? (
            <span className="h-8 w-24 animate-pulse rounded-full bg-muted" />
          ) : isAuthenticated && user ? (
            <>
              {user.role === "ADMIN" && (
                <Link href="/admin/products">
                  <Button variant="secondary" size="sm" className="gap-1.5">
                    <Shield className="h-4 w-4" />
                    <span className="hidden sm:inline">Admin Catalog</span>
                  </Button>
                </Link>
              )}
              <Link href="/account">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <UserIcon className="h-4 w-4" />
                  <span className="hidden sm:inline">{user.firstName}</span>
                </Button>
              </Link>
              <Link href="/account/addresses">
                <Button variant="ghost" size="sm" className="gap-1.5">
                  <MapPin className="h-4 w-4" />
                  <span className="hidden sm:inline">Addresses</span>
                </Button>
              </Link>
              <Button variant="outline" size="sm" onClick={handleLogout} className="gap-1.5">
                <LogOut className="h-4 w-4" />
                <span>Sign out</span>
              </Button>
            </>
          ) : (
            <>
              <Link href="/login">
                <Button variant="ghost" size="sm">
                  Sign in
                </Button>
              </Link>
              <Link href="/register">
                <Button size="sm">Create account</Button>
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
