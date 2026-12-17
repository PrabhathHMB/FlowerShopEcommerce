"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Edit3, Plus, Search, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { apiFetch, apiFetchEnvelope, ApiError } from "@/lib/api-client";
import type {
  AdminCategory,
  AdminProduct,
  PaginationMeta,
  ProductStatus,
} from "@/lib/types/catalog";

function formatLkr(amount: number) {
  return `LKR ${amount.toLocaleString("en-LK", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export default function AdminProductsPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [categoryId, setCategoryId] = useState("");
  const [statusFilter, setStatusFilter] = useState<"" | ProductStatus>("");
  const [errorBanner, setErrorBanner] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const res = await apiFetch<{ categories: AdminCategory[] }>("/admin/categories");
      return res.categories;
    },
  });

  const productsQuery = useQuery({
    queryKey: ["admin", "products", { page, search, categoryId, statusFilter }],
    queryFn: async () => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "15",
      });
      if (search) qs.set("search", search);
      if (categoryId) qs.set("categoryId", categoryId);
      if (statusFilter) qs.set("status", statusFilter);

      return apiFetchEnvelope<{ products: AdminProduct[] }, { pagination: PaginationMeta }>(
        `/admin/products?${qs.toString()}`,
      );
    },
  });

  const toggleFeaturedMutation = useMutation({
    mutationFn: ({ id, isFeatured }: { id: string; isFeatured: boolean }) =>
      apiFetch<{ product: AdminProduct }>(`/admin/products/${id}/featured`, {
        method: "PATCH",
        body: { isFeatured },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (err) =>
      setErrorBanner(err instanceof ApiError ? err.message : "Failed to update featured flag"),
  });

  const changeStatusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: ProductStatus }) =>
      apiFetch<{ product: AdminProduct }>(`/admin/products/${id}/status`, {
        method: "PATCH",
        body: { status },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (err) =>
      setErrorBanner(err instanceof ApiError ? err.message : "Failed to update product status"),
  });

  const archiveMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ message: string }>(`/admin/products/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
    },
    onError: (err) =>
      setErrorBanner(err instanceof ApiError ? err.message : "Failed to archive product"),
  });

  const products = productsQuery.data?.data.products ?? [];
  const pagination = productsQuery.data?.meta?.pagination;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-medium">Product Management</h2>
          <p className="text-sm text-muted-foreground">
            Create, edit, feature, and manage flower bouquets, variants, images, and availability.
          </p>
        </div>

        <Link href="/admin/products/new">
          <Button className="gap-1.5">
            <Plus className="h-4 w-4" />
            <span>Create Product</span>
          </Button>
        </Link>
      </div>

      {errorBanner && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorBanner}
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-2xl border border-border/80 bg-card p-4">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setSearch(searchInput.trim());
          }}
          className="flex flex-1 items-center gap-2"
        >
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute top-2.5 left-3 h-4 w-4 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search name, slug, or SKU…"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
        </form>

        <select
          aria-label="Filter by category"
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">All Categories</option>
          {(categoriesQuery.data ?? []).map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>

        <select
          aria-label="Filter by status"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value as "" | ProductStatus);
            setPage(1);
          }}
          className="h-9 rounded-md border border-input bg-transparent px-3 text-sm"
        >
          <option value="">All Statuses</option>
          <option value="ACTIVE">Active</option>
          <option value="DRAFT">Draft</option>
          <option value="ARCHIVED">Archived</option>
        </select>
      </div>

      {productsQuery.isLoading ? (
        <div className="rounded-3xl border border-border/80 bg-card p-10 text-center text-sm text-muted-foreground">
          Loading products…
        </div>
      ) : products.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <p className="font-serif text-xl font-medium">No products match your filters</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Clear your search filters or create a new floral arrangement.
          </p>
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border/80 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border/80 bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Product</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Base Price</th>
                  <th className="px-4 py-3">Variants / Stock</th>
                  <th className="px-4 py-3">Featured</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {products.map((prod) => {
                  const thumb = prod.images.find((i) => i.isPrimary) ?? prod.images[0];
                  return (
                    <tr key={prod.id} className="hover:bg-muted/20">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          {thumb ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img
                              src={thumb.url}
                              alt={thumb.alt ?? prod.name}
                              className="h-11 w-11 rounded-xl object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">
                              No img
                            </div>
                          )}
                          <div>
                            <p className="font-medium text-foreground">{prod.name}</p>
                            <p className="font-mono text-xs text-muted-foreground">
                              /{prod.slug} {prod.sku ? `• ${prod.sku}` : ""}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3 text-xs font-medium">{prod.category.name}</td>

                      <td className="px-4 py-3 font-medium">{formatLkr(prod.basePrice)}</td>

                      <td className="px-4 py-3 text-xs">
                        <span>{prod.variants.length} variant(s)</span>
                        <span className="mx-1.5 text-muted-foreground">•</span>
                        <span
                          className={
                            prod.totalAvailableStock <= 5
                              ? "font-medium text-destructive"
                              : "text-muted-foreground"
                          }
                        >
                          {prod.totalAvailableStock} avail
                        </span>
                      </td>

                      <td className="px-4 py-3">
                        <button
                          type="button"
                          aria-label={prod.isFeatured ? "Unfeature product" : "Feature product"}
                          onClick={() =>
                            toggleFeaturedMutation.mutate({
                              id: prod.id,
                              isFeatured: !prod.isFeatured,
                            })
                          }
                          className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium transition-colors ${
                            prod.isFeatured
                              ? "bg-secondary text-secondary-foreground"
                              : "bg-muted text-muted-foreground hover:bg-secondary/60"
                          }`}
                        >
                          <Star
                            className={`h-3.5 w-3.5 ${prod.isFeatured ? "fill-current" : ""}`}
                          />
                          <span>{prod.isFeatured ? "Featured" : "Standard"}</span>
                        </button>
                      </td>

                      <td className="px-4 py-3">
                        <select
                          aria-label={`Status for ${prod.name}`}
                          value={prod.status}
                          onChange={(e) =>
                            changeStatusMutation.mutate({
                              id: prod.id,
                              status: e.target.value as ProductStatus,
                            })
                          }
                          className="h-8 rounded-md border border-input bg-transparent px-2 text-xs font-medium"
                        >
                          <option value="ACTIVE">ACTIVE</option>
                          <option value="DRAFT">DRAFT</option>
                          <option value="ARCHIVED">ARCHIVED</option>
                        </select>
                      </td>

                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link href={`/admin/products/${prod.id}`}>
                            <Button variant="outline" size="sm" className="gap-1">
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>Edit / Media</span>
                            </Button>
                          </Link>
                          <Button
                            variant="ghost"
                            size="sm"
                            className="text-destructive hover:text-destructive"
                            onClick={() => archiveMutation.mutate(prod.id)}
                            disabled={archiveMutation.isPending}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-border/70 px-4 py-3 text-xs text-muted-foreground">
              <span>
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} products)
              </span>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasPrevPage}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                >
                  Previous
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!pagination.hasNextPage}
                  onClick={() => setPage((p) => p + 1)}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
