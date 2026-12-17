"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { AdminCategory, AdminProduct } from "@/lib/types/catalog";
import {
  createProductFormSchema,
  type CreateProductFormValues,
} from "@/lib/validators/catalog";

export default function NewAdminProductPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [serverError, setServerError] = useState<string | null>(null);

  const categoriesQuery = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const res = await apiFetch<{ categories: AdminCategory[] }>("/admin/categories");
      return res.categories;
    },
  });

  const form = useForm<CreateProductFormValues>({
    resolver: zodResolver(createProductFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      sku: "",
      categoryId: "",
      shortDescription: "",
      description: "",
      seoTitle: "",
      seoDescription: "",
      status: "DRAFT",
      isAvailable: true,
      isFeatured: false,
      variants: [
        {
          name: "Small (6 stems)",
          sku: "",
          description: "",
          price: 4500,
          compareAtPrice: "",
          isActive: true,
          initialStock: 10,
          lowStockThreshold: 5,
        },
        {
          name: "Medium (12 stems)",
          sku: "",
          description: "",
          price: 7200,
          compareAtPrice: "",
          isActive: true,
          initialStock: 10,
          lowStockThreshold: 5,
        },
      ],
    },
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "variants",
  });

  const createMutation = useMutation({
    mutationFn: async (values: CreateProductFormValues) => {
      return apiFetch<{ product: AdminProduct }>("/admin/products", {
        method: "POST",
        body: {
          name: values.name,
          ...(values.slug ? { slug: values.slug } : {}),
          sku: values.sku ? values.sku : null,
          categoryId: values.categoryId,
          shortDescription: values.shortDescription || null,
          description: values.description,
          seoTitle: values.seoTitle || null,
          seoDescription: values.seoDescription || null,
          status: values.status,
          isAvailable: values.isAvailable,
          isFeatured: values.isFeatured,
          variants: values.variants.map((v, idx) => ({
            name: v.name,
            sku: v.sku,
            description: v.description || null,
            price: v.price,
            compareAtPrice: v.compareAtPrice ? Number(v.compareAtPrice) : null,
            isActive: v.isActive,
            sortOrder: idx,
            initialStock: v.initialStock,
            lowStockThreshold: v.lowStockThreshold,
          })),
        },
      });
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      router.push(`/admin/products/${res.product.id}`);
    },
    onError: (err) => {
      setServerError(err instanceof ApiError ? err.message : "Could not create product.");
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to products
          </Link>
          <h2 className="mt-1 font-serif text-2xl font-medium">Create New Flower Product</h2>
        </div>
      </div>

      {serverError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {serverError}
        </div>
      )}

      <form
        onSubmit={form.handleSubmit((v) => {
          setServerError(null);
          createMutation.mutate(v);
        })}
        className="space-y-8"
        noValidate
      >
        <section className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <h3 className="font-serif text-xl font-medium">Core Information</h3>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="prod-name">Product name</Label>
              <Input
                id="prod-name"
                placeholder="Blush Garden Rose Bouquet"
                {...form.register("name")}
              />
              {form.formState.errors.name && (
                <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-category">Category</Label>
              <select
                id="prod-category"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                {...form.register("categoryId")}
              >
                <option value="">Select category…</option>
                {(categoriesQuery.data ?? []).map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
              {form.formState.errors.categoryId && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.categoryId.message}
                </p>
              )}
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label htmlFor="prod-slug">Slug (auto-generated if blank)</Label>
              <Input
                id="prod-slug"
                placeholder="blush-garden-rose-bouquet"
                {...form.register("slug")}
              />
              {form.formState.errors.slug && (
                <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-sku">Master SKU (optional)</Label>
              <Input id="prod-sku" placeholder="BB-ROSE-001" {...form.register("sku")} />
              {form.formState.errors.sku && (
                <p className="text-xs text-destructive">{form.formState.errors.sku.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="prod-status">Publication status</Label>
              <select
                id="prod-status"
                className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm shadow-xs"
                {...form.register("status")}
              >
                <option value="DRAFT">Draft</option>
                <option value="ACTIVE">Active</option>
                <option value="ARCHIVED">Archived</option>
              </select>
            </div>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-short">Short description</Label>
            <Input
              id="prod-short"
              placeholder="Hand-tied pastel roses wrapped in cream linen paper."
              {...form.register("shortDescription")}
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="prod-desc">Full floral description</Label>
            <textarea
              id="prod-desc"
              rows={4}
              className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
              placeholder="Describe stems, scent notes, presentation, and care instructions…"
              {...form.register("description")}
            />
            {form.formState.errors.description && (
              <p className="text-xs text-destructive">
                {form.formState.errors.description.message}
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-6 pt-1">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                {...form.register("isAvailable")}
              />
              <span>Available for purchase</span>
            </label>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                {...form.register("isFeatured")}
              />
              <span>Featured bouquet on storefront</span>
            </label>
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-serif text-xl font-medium">Bouquet Variants &amp; Initial Stock</h3>
              <p className="text-xs text-muted-foreground">
                Define bouquet sizes (Small, Medium, Large, Premium), LKR pricing, and initial
                inventory. Base price is calculated automatically from the lowest active variant.
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              className="gap-1"
              onClick={() =>
                append({
                  name: "Large (24 stems)",
                  sku: "",
                  description: "",
                  price: 11500,
                  compareAtPrice: "",
                  isActive: true,
                  initialStock: 8,
                  lowStockThreshold: 5,
                })
              }
            >
              <Plus className="h-3.5 w-3.5" /> Add Variant
            </Button>
          </div>

          <div className="space-y-4">
            {fields.map((field, idx) => (
              <div
                key={field.id}
                className="rounded-2xl border border-border/70 bg-background p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                    Variant #{idx + 1}
                  </span>
                  {fields.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => remove(idx)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  )}
                </div>

                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="space-y-1">
                    <Label>Size / Variant Name</Label>
                    <Input
                      placeholder="Small / Medium / Large / Premium"
                      {...form.register(`variants.${idx}.name`)}
                    />
                    {form.formState.errors.variants?.[idx]?.name && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.variants[idx]?.name?.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label>Variant SKU</Label>
                    <Input
                      placeholder={`BB-SKU-${idx + 1}`}
                      {...form.register(`variants.${idx}.sku`)}
                    />
                    {form.formState.errors.variants?.[idx]?.sku && (
                      <p className="text-xs text-destructive">
                        {form.formState.errors.variants[idx]?.sku?.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1">
                    <Label>Price (LKR)</Label>
                    <Input
                      type="number"
                      min={0}
                      step="0.01"
                      {...form.register(`variants.${idx}.price`, { valueAsNumber: true })}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label>Initial Stock</Label>
                    <Input
                      type="number"
                      min={0}
                      {...form.register(`variants.${idx}.initialStock`, { valueAsNumber: true })}
                    />
                  </div>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="space-y-1 sm:col-span-2">
                    <Label>Optional Variant Description</Label>
                    <Input
                      placeholder="e.g. 12 premium stems with satin ribbon"
                      {...form.register(`variants.${idx}.description`)}
                    />
                  </div>

                  <div className="space-y-1">
                    <Label>Low-Stock Alert Threshold</Label>
                    <Input
                      type="number"
                      min={0}
                      {...form.register(`variants.${idx}.lowStockThreshold`, {
                        valueAsNumber: true,
                      })}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <h3 className="font-serif text-xl font-medium">Search Engine Metadata (SEO)</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-1.5">
              <Label htmlFor="seo-title">SEO Title</Label>
              <Input
                id="seo-title"
                placeholder="Blush Garden Rose Bouquet | Bloom & Bliss Sri Lanka"
                {...form.register("seoTitle")}
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="seo-desc">SEO Meta Description</Label>
              <Input
                id="seo-desc"
                placeholder="Order fresh blush garden roses delivered across Colombo & Sri Lanka."
                {...form.register("seoDescription")}
              />
            </div>
          </div>
        </section>

        <div className="flex items-center gap-3">
          <Button type="submit" size="lg" disabled={createMutation.isPending}>
            {createMutation.isPending ? "Creating Product…" : "Create Product & Continue to Images"}
          </Button>
          <Link href="/admin/products">
            <Button type="button" variant="outline" size="lg">
              Cancel
            </Button>
          </Link>
        </div>
      </form>
    </div>
  );
}
