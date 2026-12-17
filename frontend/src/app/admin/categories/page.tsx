"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, ImagePlus, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { AdminCategory } from "@/lib/types/catalog";
import { categoryFormSchema, type CategoryFormValues } from "@/lib/validators/catalog";

const ADMIN_CATEGORIES_KEY = ["admin", "categories"] as const;

export default function AdminCategoriesPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<AdminCategory | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingCat, setDeletingCat] = useState<AdminCategory | null>(null);
  const [reassignTargetId, setReassignTargetId] = useState<string>("");

  const categoriesQuery = useQuery({
    queryKey: ADMIN_CATEGORIES_KEY,
    queryFn: async () => {
      const res = await apiFetch<{ categories: AdminCategory[] }>("/admin/categories");
      return res.categories;
    },
  });

  const form = useForm<CategoryFormValues>({
    resolver: zodResolver(categoryFormSchema),
    defaultValues: {
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      sortOrder: 0,
      isActive: true,
    },
  });

  const closeForm = () => {
    setEditing(null);
    setShowForm(false);
    form.reset({
      name: "",
      slug: "",
      description: "",
      imageUrl: "",
      sortOrder: 0,
      isActive: true,
    });
  };

  const saveMutation = useMutation({
    mutationFn: async (values: CategoryFormValues) => {
      const payload = {
        name: values.name,
        ...(values.slug ? { slug: values.slug } : {}),
        description: values.description ? values.description : null,
        imageUrl: values.imageUrl ? values.imageUrl : null,
        sortOrder: values.sortOrder,
        isActive: values.isActive,
      };
      if (editing) {
        return apiFetch<{ category: AdminCategory }>(`/admin/categories/${editing.id}`, {
          method: "PATCH",
          body: payload,
        });
      }
      return apiFetch<{ category: AdminCategory }>("/admin/categories", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: (_, vars) => {
      queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_KEY });
      setNotice(`Category "${vars.name}" saved successfully.`);
      setActionError(null);
      closeForm();
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Could not save category.");
    },
  });

  const toggleActiveMutation = useMutation({
    mutationFn: (cat: AdminCategory) =>
      apiFetch<{ category: AdminCategory }>(`/admin/categories/${cat.id}`, {
        method: "PATCH",
        body: { isActive: !cat.isActive },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_KEY });
    },
  });

  const uploadImageMutation = useMutation({
    mutationFn: async ({ id, file }: { id: string; file: File }) => {
      const fd = new FormData();
      fd.append("image", file);
      return apiFetch<{ category: AdminCategory }>(`/admin/categories/${id}/image`, {
        method: "POST",
        body: fd,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_KEY });
      setNotice("Category image uploaded.");
      setActionError(null);
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Image upload failed.");
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async ({ id, reassignTo }: { id: string; reassignTo?: string }) => {
      const qs = reassignTo ? `?reassignToCategoryId=${encodeURIComponent(reassignTo)}` : "";
      return apiFetch<{ message: string; reassignedProducts: number }>(
        `/admin/categories/${id}${qs}`,
        { method: "DELETE" },
      );
    },
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ADMIN_CATEGORIES_KEY });
      setDeletingCat(null);
      setReassignTargetId("");
      setNotice(
        res.reassignedProducts > 0
          ? `Category archived and ${res.reassignedProducts} product(s) reassigned.`
          : "Category archived.",
      );
      setActionError(null);
    },
    onError: (err) => {
      setActionError(err instanceof ApiError ? err.message : "Could not archive category.");
    },
  });

  const startEdit = (cat: AdminCategory) => {
    setEditing(cat);
    form.reset({
      name: cat.name,
      slug: cat.slug,
      description: cat.description ?? "",
      imageUrl: cat.imageUrl ?? "",
      sortOrder: cat.sortOrder,
      isActive: cat.isActive,
    });
    setShowForm(true);
    setActionError(null);
  };

  const categories = categoriesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-medium">Category Management</h2>
          <p className="text-sm text-muted-foreground">
            Manage storefront flower categories, ordering, status, and cover photography.
          </p>
        </div>

        {!showForm && (
          <Button
            onClick={() => {
              closeForm();
              setShowForm(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>New Category</span>
          </Button>
        )}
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

      {actionError && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {actionError}
        </div>
      )}

      {showForm && (
        <section className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <h3 className="font-serif text-xl font-medium">
            {editing ? `Edit Category: ${editing.name}` : "Create Flower Category"}
          </h3>

          <form
            onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="cat-name">Category name</Label>
                <Input id="cat-name" placeholder="Roses" {...form.register("name")} />
                {form.formState.errors.name && (
                  <p className="text-xs text-destructive">{form.formState.errors.name.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-slug">Slug (auto if blank)</Label>
                <Input id="cat-slug" placeholder="roses" {...form.register("slug")} />
                {form.formState.errors.slug && (
                  <p className="text-xs text-destructive">{form.formState.errors.slug.message}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="cat-sort">Display order</Label>
                <Input
                  id="cat-sort"
                  type="number"
                  min={0}
                  {...form.register("sortOrder", { valueAsNumber: true })}
                />
                {form.formState.errors.sortOrder && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.sortOrder.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-image">Cover image URL (optional; or upload via Cloudinary card)</Label>
              <Input
                id="cat-image"
                placeholder="https://res.cloudinary.com/..."
                {...form.register("imageUrl")}
              />
              {form.formState.errors.imageUrl && (
                <p className="text-xs text-destructive">{form.formState.errors.imageUrl.message}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="cat-desc">Description</Label>
              <textarea
                id="cat-desc"
                rows={3}
                className="flex w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs"
                placeholder="Timeless long-stem roses hand-tied fresh…"
                {...form.register("description")}
              />
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                {...form.register("isActive")}
              />
              <span>Active and visible on customer storefront</span>
            </label>

            <div className="flex gap-2 pt-2">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editing ? "Update Category" : "Create Category"}
              </Button>
              <Button type="button" variant="outline" onClick={closeForm}>
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      {deletingCat && (
        <section className="rounded-3xl border border-destructive/40 bg-card p-6">
          <h3 className="font-serif text-xl font-medium">
            Archive Category &ldquo;{deletingCat.name}&rdquo;
          </h3>
          <p className="mt-1 text-sm text-muted-foreground">
            This category currently has{" "}
            <strong>{deletingCat.totalProductCount} product(s)</strong>. If active or draft products
            depend on it, select another category below to reassign them safely before archiving.
          </p>

          <div className="mt-4 max-w-sm space-y-1.5">
            <Label htmlFor="reassign-cat">Reassign products to (optional if none active)</Label>
            <select
              id="reassign-cat"
              value={reassignTargetId}
              onChange={(e) => setReassignTargetId(e.target.value)}
              className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
            >
              <option value="">Do not reassign</option>
              {categories
                .filter((c) => c.id !== deletingCat.id)
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </div>

          <div className="mt-4 flex gap-2">
            <Button
              variant="destructive"
              disabled={deleteMutation.isPending}
              onClick={() =>
                deleteMutation.mutate({
                  id: deletingCat.id,
                  reassignTo: reassignTargetId || undefined,
                })
              }
            >
              {deleteMutation.isPending ? "Archiving…" : "Confirm Archive"}
            </Button>
            <Button
              variant="outline"
              onClick={() => {
                setDeletingCat(null);
                setReassignTargetId("");
              }}
            >
              Cancel
            </Button>
          </div>
        </section>
      )}

      {categoriesQuery.isLoading ? (
        <div className="rounded-3xl border border-border/80 bg-card p-10 text-center text-sm text-muted-foreground">
          Loading categories…
        </div>
      ) : (
        <div className="overflow-hidden rounded-3xl border border-border/80 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border/80 bg-muted/50 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-4 py-3">Order</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Slug</th>
                  <th className="px-4 py-3">Products</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {categories.map((cat) => (
                  <tr key={cat.id} className="hover:bg-muted/20">
                    <td className="px-4 py-3 font-mono text-xs">{cat.sortOrder}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {cat.imageUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={cat.imageUrl}
                            alt={cat.name}
                            className="h-10 w-10 rounded-xl object-cover"
                          />
                        ) : (
                          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-muted text-xs text-muted-foreground">
                            —
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-foreground">{cat.name}</p>
                          {cat.description && (
                            <p className="max-w-xs truncate text-xs text-muted-foreground">
                              {cat.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                      {cat.slug}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {cat.productCount} active / {cat.totalProductCount} total
                    </td>
                    <td className="px-4 py-3">
                      <button
                        type="button"
                        onClick={() => toggleActiveMutation.mutate(cat)}
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          cat.isActive
                            ? "bg-accent text-accent-foreground"
                            : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {cat.isActive ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <label className="inline-flex cursor-pointer items-center gap-1 rounded-md border border-border px-2.5 py-1 text-xs font-medium hover:bg-muted">
                          <ImagePlus className="h-3.5 w-3.5" />
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            className="hidden"
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                uploadImageMutation.mutate({ id: cat.id, file });
                                e.target.value = "";
                              }
                            }}
                          />
                        </label>
                        <Button variant="outline" size="sm" onClick={() => startEdit(cat)}>
                          Edit
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeletingCat(cat)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
