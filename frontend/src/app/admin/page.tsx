"use client";

import Link from "next/link";
import { Boxes, FolderTree, Package, PlusCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function AdminIndexPage() {
  return (
    <div className="grid gap-6 sm:grid-cols-3">
      <div className="rounded-3xl border border-border/80 bg-card p-6">
        <Package className="h-6 w-6 text-primary" />
        <h2 className="mt-3 font-serif text-2xl font-medium">Products &amp; Variants</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Manage flower bouquets, sizes, pricing in LKR, featured status, SEO metadata, and
          Cloudinary gallery photos.
        </p>
        <div className="mt-5 flex flex-wrap gap-2">
          <Link href="/admin/products">
            <Button size="sm">Manage Products</Button>
          </Link>
          <Link href="/admin/products/new">
            <Button size="sm" variant="outline" className="gap-1">
              <PlusCircle className="h-3.5 w-3.5" /> New
            </Button>
          </Link>
        </div>
      </div>

      <div className="rounded-3xl border border-border/80 bg-card p-6">
        <FolderTree className="h-6 w-6 text-primary" />
        <h2 className="mt-3 font-serif text-2xl font-medium">Flower Categories</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Organize Roses, Tulips, Lilies, Orchids, Wedding &amp; Sympathy collections, display
          order, and category cover imagery.
        </p>
        <div className="mt-5">
          <Link href="/admin/categories">
            <Button size="sm">Manage Categories</Button>
          </Link>
        </div>
      </div>

      <div className="rounded-3xl border border-border/80 bg-card p-6">
        <Boxes className="h-6 w-6 text-primary" />
        <h2 className="mt-3 font-serif text-2xl font-medium">Inventory &amp; Movements</h2>
        <p className="mt-1.5 text-sm text-muted-foreground">
          Track on-hand, reserved, and available stock, monitor low-stock alerts, and record
          audited stock adjustments.
        </p>
        <div className="mt-5">
          <Link href="/admin/inventory">
            <Button size="sm">Open Inventory</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
