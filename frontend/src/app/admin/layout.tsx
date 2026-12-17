"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Boxes, FolderTree, Package, PlusCircle } from "lucide-react";
import { AdminRoute } from "@/components/auth/admin-route";
import { cn } from "@/lib/utils";

const adminNavItems = [
  { href: "/admin/products", label: "Products", icon: Package },
  { href: "/admin/products/new", label: "Add Product", icon: PlusCircle },
  { href: "/admin/categories", label: "Categories", icon: FolderTree },
  { href: "/admin/inventory", label: "Inventory & Stock", icon: Boxes },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  if (pathname === "/admin/login") {
    return <>{children}</>;
  }

  return (
    <AdminRoute>
      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col gap-4 border-b border-border/80 pb-6 md:flex-row md:items-end md:justify-between">
          <div>
            <p className="text-xs font-medium tracking-widest text-primary uppercase">
              Bloom &amp; Bliss Administration
            </p>
            <h1 className="mt-1 font-serif text-3xl font-medium text-foreground">
              Catalog &amp; Inventory Studio
            </h1>
          </div>

          <nav aria-label="Admin catalog navigation" className="flex flex-wrap gap-2">
            {adminNavItems.map((item) => {
              const Icon = item.icon;
              const active =
                item.href === "/admin/products"
                  ? pathname === "/admin/products" ||
                    (pathname?.startsWith("/admin/products/") && pathname !== "/admin/products/new")
                  : pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors",
                    active
                      ? "bg-primary text-primary-foreground"
                      : "border border-border/70 bg-card text-muted-foreground hover:bg-secondary hover:text-secondary-foreground",
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>
        </div>

        {children}
      </div>
    </AdminRoute>
  );
}
