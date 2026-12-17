"use client";

import React, { use, useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  CheckCircle2,
  ImagePlus,
  Plus,
  Star,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import type {
  AdminCategory,
  AdminProduct,
  ProductImageItem,
} from "@/lib/types/catalog";
import {
  updateProductFormSchema,
  type UpdateProductFormValues,
} from "@/lib/validators/catalog";

export default function EditAdminProductPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const queryClient = useQueryClient();

  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Add-variant local state
  const [showAddVariant, setShowAddVariant] = useState(false);
  const [newVarName, setNewVarName] = useState("Large (24 stems)");
  const [newVarSku, setNewVarSku] = useState("");
  const [newVarDesc, setNewVarDesc] = useState("");
  const [newVarPrice, setNewVarPrice] = useState(9500);
  const [newVarStock, setNewVarStock] = useState(10);

  // Image URL / Upload local state
  const [newImgUrl, setNewImgUrl] = useState("");
  const [newImgAlt, setNewImgAlt] = useState("");

  const productQuery = useQuery({
    queryKey: ["admin", "product", id],
    queryFn: async () => {
      const res = await apiFetch<{ product: AdminProduct }>(`/admin/products/${id}`);
      return res.product;
    },
  });

  const categoriesQuery = useQuery({
    queryKey: ["admin", "categories"],
    queryFn: async () => {
      const res = await apiFetch<{ categories: AdminCategory[] }>("/admin/categories");
      return res.categories;
    },
  });

  const cloudinaryStatusQuery = useQuery({
    queryKey: ["admin", "cloudinary-status"],
    queryFn: () =>
      apiFetch<{ configured: boolean; allowedMimeTypes: string[] }>("/admin/images/status"),
  });

  const form = useForm<UpdateProductFormValues>({
    resolver: zodResolver(updateProductFormSchema),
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
    },
  });

  useEffect(() => {
    const p = productQuery.data;
    if (p) {
      form.reset({
        name: p.name,
        slug: p.slug,
        sku: p.sku ?? "",
        categoryId: p.categoryId,
        shortDescription: p.shortDescription ?? "",
        description: p.description,
        seoTitle: p.seoTitle ?? "",
        seoDescription: p.seoDescription ?? "",
        status: p.status,
        isAvailable: p.isAvailable,
        isFeatured: p.isFeatured,
      });
    }
  }, [productQuery.data, form]);

  const refreshProduct = () => {
    queryClient.invalidateQueries({ queryKey: ["admin", "product", id] });
    queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
  };

  const updateProductMutation = useMutation({
    mutationFn: (values: UpdateProductFormValues) =>
      apiFetch<{ product: AdminProduct }>(`/admin/products/${id}`, {
        method: "PATCH",
        body: {
          name: values.name,
          slug: values.slug,
          sku: values.sku ? values.sku : null,
          categoryId: values.categoryId,
          shortDescription: values.shortDescription || null,
          description: values.description,
          seoTitle: values.seoTitle || null,
          seoDescription: values.seoDescription || null,
          status: values.status,
          isAvailable: values.isAvailable,
          isFeatured: values.isFeatured,
        },
      }),
    onSuccess: () => {
      refreshProduct();
      setNotice("Product details saved.");
      setErrorMsg(null);
    },
    onError: (err) => setErrorMsg(err instanceof ApiError ? err.message : "Save failed."),
  });

  const addVariantMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ product: AdminProduct }>(`/admin/products/${id}/variants`, {
        method: "POST",
        body: {
          name: newVarName,
          sku: newVarSku,
          description: newVarDesc || null,
          price: Number(newVarPrice),
          initialStock: Number(newVarStock),
          isActive: true,
        },
      }),
    onSuccess: () => {
      refreshProduct();
      setShowAddVariant(false);
      setNewVarSku("");
      setNewVarDesc("");
      setNotice("Bouquet variant added.");
      setErrorMsg(null);
    },
    onError: (err) =>
      setErrorMsg(err instanceof ApiError ? err.message : "Could not add variant."),
  });

  const toggleVariantMutation = useMutation({
    mutationFn: ({ variantId, isActive }: { variantId: string; isActive: boolean }) =>
      apiFetch<{ product: AdminProduct }>(`/admin/products/${id}/variants/${variantId}`, {
        method: "PATCH",
        body: { isActive },
      }),
    onSuccess: refreshProduct,
    onError: (err) =>
      setErrorMsg(err instanceof ApiError ? err.message : "Could not update variant."),
  });

  const deleteVariantMutation = useMutation({
    mutationFn: (variantId: string) =>
      apiFetch<{ product: AdminProduct }>(`/admin/products/${id}/variants/${variantId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      refreshProduct();
      setNotice("Variant removed.");
    },
    onError: (err) =>
      setErrorMsg(err instanceof ApiError ? err.message : "Could not remove variant."),
  });

  const uploadImageMutation = useMutation({
    mutationFn: async (file: File) => {
      const allowed = ["image/jpeg", "image/png", "image/webp"];
      if (!allowed.includes(file.type)) {
        throw new Error("Only JPEG, PNG, and WebP images are permitted.");
      }
      if (file.size > 5 * 1024 * 1024) {
        throw new Error("Image must be 5MB or smaller.");
      }
      const fd = new FormData();
      fd.append("image", file);
      if (newImgAlt.trim()) fd.append("alt", newImgAlt.trim());
      return apiFetch<{ image: ProductImageItem }>(`/admin/products/${id}/images/upload`, {
        method: "POST",
        body: fd,
      });
    },
    onSuccess: () => {
      refreshProduct();
      setNewImgAlt("");
      setNotice("Image uploaded to Cloudinary and attached.");
      setErrorMsg(null);
    },
    onError: (err) =>
      setErrorMsg(err instanceof Error ? err.message : "Image upload failed."),
  });

  const registerImageMutation = useMutation({
    mutationFn: () =>
      apiFetch<{ image: ProductImageItem }>(`/admin/products/${id}/images`, {
        method: "POST",
        body: {
          url: newImgUrl.trim(),
          alt: newImgAlt.trim() || null,
        },
      }),
    onSuccess: () => {
      refreshProduct();
      setNewImgUrl("");
      setNewImgAlt("");
      setNotice("Image added to product gallery.");
      setErrorMsg(null);
    },
    onError: (err) =>
      setErrorMsg(err instanceof ApiError ? err.message : "Could not register image URL."),
  });

  const setPrimaryImageMutation = useMutation({
    mutationFn: (imageId: string) =>
      apiFetch<{ image: ProductImageItem }>(
        `/admin/products/${id}/images/${imageId}/primary`,
        { method: "PATCH" },
      ),
    onSuccess: () => {
      refreshProduct();
      setNotice("Primary product photo updated.");
    },
  });

  const reorderImagesMutation = useMutation({
    mutationFn: (items: Array<{ id: string; sortOrder: number }>) =>
      apiFetch<{ images: ProductImageItem[] }>(`/admin/products/${id}/images/reorder`, {
        method: "PATCH",
        body: { items },
      }),
    onSuccess: refreshProduct,
  });

  const deleteImageMutation = useMutation({
    mutationFn: (imageId: string) =>
      apiFetch<{ message: string }>(`/admin/products/${id}/images/${imageId}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      refreshProduct();
      setNotice("Image deleted.");
    },
  });

  if (productQuery.isLoading) {
    return (
      <div className="rounded-3xl border border-border/80 bg-card p-12 text-center text-sm text-muted-foreground">
        Loading product details…
      </div>
    );
  }

  const product = productQuery.data;
  if (!product) {
    return (
      <div className="rounded-3xl border border-border/80 bg-card p-12 text-center">
        <p className="font-serif text-xl font-medium">Product not found</p>
        <Link href="/admin/products" className="mt-4 inline-block">
          <Button variant="outline">Back to Products</Button>
        </Link>
      </div>
    );
  }

  const moveImage = (index: number, direction: -1 | 1) => {
    const list = [...product.images];
    const target = index + direction;
    if (target < 0 || target >= list.length) return;
    const temp = list[index];
    list[index] = list[target];
    list[target] = temp;
    reorderImagesMutation.mutate(list.map((img, idx) => ({ id: img.id, sortOrder: idx })));
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1 text-xs font-medium text-primary hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" /> Back to products
          </Link>
          <h2 className="mt-1 font-serif text-2xl font-medium">{product.name}</h2>
          <p className="text-xs text-muted-foreground">
            Base Price: LKR {product.basePrice.toLocaleString("en-LK")} • Total Available Stock:{" "}
            {product.totalAvailableStock}
          </p>
        </div>

        <Link href="/admin/inventory">
          <Button variant="outline" size="sm">
            Adjust Stock in Inventory
          </Button>
        </Link>
      </div>

      {notice && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-primary/25 bg-accent/50 px-4 py-3 text-sm text-accent-foreground"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {/* 1. Product Details Form */}
      <form
        onSubmit={form.handleSubmit((v) => updateProductMutation.mutate(v))}
        className="space-y-5 rounded-3xl border border-border/80 bg-card p-6 sm:p-8"
        noValidate
      >
        <h3 className="font-serif text-xl font-medium">Product Details &amp; SEO</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Name</Label>
            <Input {...form.register("name")} />
            {form.formState.errors.name && (
              <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label>Category</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              {...form.register("categoryId")}
            >
              {(categoriesQuery.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-3">
          <div className="space-y-1.5">
            <Label>Slug</Label>
            <Input {...form.register("slug")} />
          </div>

          <div className="space-y-1.5">
            <Label>Master SKU</Label>
            <Input {...form.register("sku")} />
          </div>

          <div className="space-y-1.5">
            <Label>Status</Label>
            <select
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
              {...form.register("status")}
            >
              <option value="DRAFT">DRAFT</option>
              <option value="ACTIVE">ACTIVE</option>
              <option value="ARCHIVED">ARCHIVED</option>
            </select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>Short Description</Label>
          <Input {...form.register("shortDescription")} />
        </div>

        <div className="space-y-1.5">
          <Label>Full Description</Label>
          <textarea
            rows={4}
            className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm"
            {...form.register("description")}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>SEO Title</Label>
            <Input {...form.register("seoTitle")} />
          </div>
          <div className="space-y-1.5">
            <Label>SEO Description</Label>
            <Input {...form.register("seoDescription")} />
          </div>
        </div>

        <div className="flex flex-wrap gap-6">
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-primary"
              {...form.register("isAvailable")}
            />
            <span>Available for purchase</span>
          </label>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              className="h-4 w-4 rounded accent-primary"
              {...form.register("isFeatured")}
            />
            <span>Featured bouquet</span>
          </label>
        </div>

        <Button type="submit" disabled={updateProductMutation.isPending}>
          {updateProductMutation.isPending ? "Saving…" : "Save Product Details"}
        </Button>
      </form>

      {/* 2. Variants Management */}
      <section className="space-y-4 rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-xl font-medium">Bouquet Variants</h3>
            <p className="text-xs text-muted-foreground">
              Manage sizes (Small, Medium, Large, Premium), SKUs, and LKR prices.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setShowAddVariant((s) => !s)}
            className="gap-1"
          >
            <Plus className="h-3.5 w-3.5" /> Add Variant
          </Button>
        </div>

        {showAddVariant && (
          <div className="rounded-2xl border border-border bg-background p-4 space-y-3">
            <div className="grid gap-3 sm:grid-cols-4">
              <div className="space-y-1">
                <Label>Variant Name</Label>
                <Input value={newVarName} onChange={(e) => setNewVarName(e.target.value)} />
              </div>
              <div className="space-y-1">
                <Label>SKU</Label>
                <Input
                  value={newVarSku}
                  onChange={(e) => setNewVarSku(e.target.value)}
                  placeholder="BB-VAR-LG"
                />
              </div>
              <div className="space-y-1">
                <Label>Price (LKR)</Label>
                <Input
                  type="number"
                  min={0}
                  value={newVarPrice}
                  onChange={(e) => setNewVarPrice(Number(e.target.value))}
                />
              </div>
              <div className="space-y-1">
                <Label>Initial Stock</Label>
                <Input
                  type="number"
                  min={0}
                  value={newVarStock}
                  onChange={(e) => setNewVarStock(Number(e.target.value))}
                />
              </div>
            </div>
            <div className="space-y-1">
              <Label>Optional Description</Label>
              <Input
                value={newVarDesc}
                onChange={(e) => setNewVarDesc(e.target.value)}
                placeholder="24 stems with signature wrapping"
              />
            </div>
            <div className="flex gap-2">
              <Button
                size="sm"
                disabled={addVariantMutation.isPending || !newVarSku.trim()}
                onClick={() => addVariantMutation.mutate()}
              >
                {addVariantMutation.isPending ? "Adding…" : "Save Variant"}
              </Button>
              <Button size="sm" variant="outline" onClick={() => setShowAddVariant(false)}>
                Cancel
              </Button>
            </div>
          </div>
        )}

        <div className="divide-y divide-border/60 rounded-2xl border border-border/70">
          {product.variants.map((v) => (
            <div
              key={v.id}
              className="flex flex-wrap items-center justify-between gap-3 p-4 text-sm"
            >
              <div>
                <p className="font-medium">
                  {v.name}{" "}
                  <span className="font-mono text-xs text-muted-foreground">({v.sku})</span>
                </p>
                {v.description && (
                  <p className="text-xs text-muted-foreground">{v.description}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground">
                  LKR {v.price.toLocaleString("en-LK")} • On hand: {v.inventory?.onHand ?? 0} •
                  Reserved: {v.inventory?.reserved ?? 0} • Available:{" "}
                  <strong>{v.inventory?.availableStock ?? 0}</strong>
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    toggleVariantMutation.mutate({ variantId: v.id, isActive: !v.isActive })
                  }
                >
                  {v.isActive ? "Active" : "Inactive"}
                </Button>
                {product.variants.length > 1 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-destructive"
                    onClick={() => deleteVariantMutation.mutate(v.id)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Cloudinary Product Image Management */}
      <section className="space-y-5 rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
        <div>
          <h3 className="font-serif text-xl font-medium">Product Images (Cloudinary)</h3>
          <p className="text-xs text-muted-foreground">
            Upload JPEG, PNG, or WebP files (max 5MB, verified via magic bytes), set the primary
            photo, and sort gallery order.
          </p>
        </div>

        {cloudinaryStatusQuery.data && !cloudinaryStatusQuery.data.configured && (
          <div className="rounded-xl border border-border bg-muted/60 px-4 py-3 text-xs text-muted-foreground">
            <strong>Cloudinary credentials not configured yet:</strong> Live file uploads will
            return <code>503 CLOUDINARY_NOT_CONFIGURED</code> until{" "}
            <code>CLOUDINARY_CLOUD_NAME</code>, <code>CLOUDINARY_API_KEY</code>, and{" "}
            <code>CLOUDINARY_API_SECRET</code> are added to <code>backend/.env</code>. You can still
            attach verified HTTPS image URLs below and manage primary/order metadata.
          </div>
        )}

        <div className="grid gap-4 rounded-2xl border border-border/70 bg-background p-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="img-alt">Alt text for next upload / URL</Label>
            <Input
              id="img-alt"
              value={newImgAlt}
              onChange={(e) => setNewImgAlt(e.target.value)}
              placeholder={`${product.name} – front bouquet view`}
            />
            <label className="inline-flex cursor-pointer items-center gap-2 rounded-md bg-primary px-4 py-2 text-xs font-medium text-primary-foreground hover:opacity-90">
              <ImagePlus className="h-4 w-4" />
              <span>
                {uploadImageMutation.isPending
                  ? "Uploading…"
                  : "Upload JPEG / PNG / WebP to Cloudinary"}
              </span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="hidden"
                disabled={uploadImageMutation.isPending}
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) {
                    uploadImageMutation.mutate(file);
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="img-url">Or attach HTTPS Image URL</Label>
            <div className="flex gap-2">
              <Input
                id="img-url"
                value={newImgUrl}
                onChange={(e) => setNewImgUrl(e.target.value)}
                placeholder="https://res.cloudinary.com/..."
              />
              <Button
                type="button"
                variant="outline"
                disabled={!newImgUrl.trim() || registerImageMutation.isPending}
                onClick={() => registerImageMutation.mutate()}
              >
                Attach
              </Button>
            </div>
          </div>
        </div>

        {product.images.length === 0 ? (
          <p className="py-6 text-center text-sm text-muted-foreground">
            No images attached to this product yet.
          </p>
        ) : (
          <div className="grid gap-4 sm:grid-cols-3">
            {product.images.map((img, idx) => (
              <div
                key={img.id}
                className="overflow-hidden rounded-2xl border border-border/80 bg-background"
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={img.url}
                  alt={img.alt ?? product.name}
                  className="h-44 w-full object-cover"
                />
                <div className="space-y-2 p-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="truncate text-muted-foreground">
                      {img.alt || "No alt text"}
                    </span>
                    {img.isPrimary && (
                      <span className="rounded-full bg-accent px-2 py-0.5 font-medium text-accent-foreground">
                        Primary
                      </span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-1 border-t border-border/60 pt-2">
                    <div className="flex gap-1">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={idx === 0}
                        onClick={() => moveImage(idx, -1)}
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={idx === product.images.length - 1}
                        onClick={() => moveImage(idx, 1)}
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </Button>
                    </div>

                    {!img.isPrimary && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="gap-1 text-xs"
                        onClick={() => setPrimaryImageMutation.mutate(img.id)}
                      >
                        <Star className="h-3.5 w-3.5" /> Primary
                      </Button>
                    )}

                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="text-destructive"
                      onClick={() => deleteImageMutation.mutate(img.id)}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
