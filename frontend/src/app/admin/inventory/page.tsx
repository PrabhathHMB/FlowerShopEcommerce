"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { AlertTriangle, CheckCircle2, History, Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, apiFetchEnvelope, ApiError } from "@/lib/api-client";
import type {
  InventoryItemDto,
  PaginationMeta,
  StockMovementDto,
} from "@/lib/types/catalog";
import {
  stockAdjustFormSchema,
  type StockAdjustFormValues,
} from "@/lib/validators/catalog";

export default function AdminInventoryPage() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [lowStockOnly, setLowStockOnly] = useState(false);

  const [selectedItem, setSelectedItem] = useState<InventoryItemDto | null>(null);
  const [historyVariantId, setHistoryVariantId] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const inventoryQuery = useQuery({
    queryKey: ["admin", "inventory", { page, search, lowStockOnly }],
    queryFn: () => {
      const qs = new URLSearchParams({
        page: String(page),
        limit: "20",
      });
      if (search) qs.set("search", search);
      if (lowStockOnly) qs.set("lowStockOnly", "true");
      return apiFetchEnvelope<{ items: InventoryItemDto[] }, { pagination: PaginationMeta }>(
        `/admin/inventory?${qs.toString()}`,
      );
    },
  });

  const lowStockQuery = useQuery({
    queryKey: ["admin", "inventory", "low-stock-alerts"],
    queryFn: () =>
      apiFetch<{ alerts: InventoryItemDto[]; count: number }>("/admin/inventory/low-stock"),
  });

  const movementsQuery = useQuery({
    queryKey: ["admin", "inventory", "movements", historyVariantId],
    queryFn: () => {
      const path = historyVariantId
        ? `/admin/inventory/${historyVariantId}/movements?limit=25`
        : `/admin/inventory/movements?limit=25`;
      return apiFetchEnvelope<{ movements: StockMovementDto[] }, { pagination: PaginationMeta }>(
        path,
      );
    },
  });

  const form = useForm<StockAdjustFormValues>({
    resolver: zodResolver(stockAdjustFormSchema),
    defaultValues: {
      mode: "ADJUST",
      type: "RESTOCK",
      quantity: 5,
      lowStockThreshold: 5,
      reason: "",
    },
  });

  const openAdjustModal = (item: InventoryItemDto) => {
    setSelectedItem(item);
    setErrorMsg(null);
    form.reset({
      mode: "ADJUST",
      type: "RESTOCK",
      quantity: 5,
      lowStockThreshold: item.lowStockThreshold,
      reason: "",
    });
  };

  const stockMutation = useMutation({
    mutationFn: async (values: StockAdjustFormValues) => {
      if (!selectedItem) throw new Error("No variant selected");
      if (values.mode === "SET") {
        if (values.quantity < 0) {
          throw new Error("Exact stock on hand cannot be negative.");
        }
        return apiFetch(`/admin/inventory/${selectedItem.variantId}`, {
          method: "PUT",
          body: {
            onHand: values.quantity,
            lowStockThreshold: values.lowStockThreshold,
            reason: values.reason,
          },
        });
      }

      if (values.quantity === 0) {
        throw new Error("Adjustment quantity cannot be zero.");
      }

      return apiFetch(`/admin/inventory/${selectedItem.variantId}/adjust`, {
        method: "POST",
        body: {
          adjustment: values.quantity,
          type: values.type,
          lowStockThreshold: values.lowStockThreshold,
          reason: values.reason,
        },
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "inventory"] });
      queryClient.invalidateQueries({ queryKey: ["admin", "products"] });
      setNotice(`Stock updated for ${selectedItem?.product.name} (${selectedItem?.variant.name}).`);
      setSelectedItem(null);
      setErrorMsg(null);
    },
    onError: (err) => {
      setErrorMsg(err instanceof ApiError || err instanceof Error ? err.message : "Update failed");
    },
  });

  const items = inventoryQuery.data?.data.items ?? [];
  const pagination = inventoryQuery.data?.meta?.pagination;
  const lowAlertCount = lowStockQuery.data?.count ?? 0;
  const movements = movementsQuery.data?.data.movements ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-serif text-2xl font-medium">Inventory &amp; Stock Ledger</h2>
          <p className="text-sm text-muted-foreground">
            Available Stock = On Hand − Reserved. Every adjustment is transactional and recorded in
            the Stock Movement ledger.
          </p>
        </div>

        {lowAlertCount > 0 && (
          <button
            type="button"
            onClick={() => {
              setLowStockOnly((v) => !v);
              setPage(1);
            }}
            className="inline-flex items-center gap-2 rounded-full border border-destructive/40 bg-destructive/10 px-4 py-2 text-xs font-medium text-destructive"
          >
            <AlertTriangle className="h-4 w-4" />
            <span>
              {lowAlertCount} Low-Stock Alert{lowAlertCount === 1 ? "" : "s"}{" "}
              {lowStockOnly ? "(Showing only alerts)" : "— Click to filter"}
            </span>
          </button>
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

      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {errorMsg}
        </div>
      )}

      {/* Transactional Stock Adjustment Panel */}
      {selectedItem && (
        <section className="rounded-3xl border border-primary/40 bg-card p-6 shadow-xs sm:p-8">
          <h3 className="font-serif text-xl font-medium">
            Update Stock: {selectedItem.product.name} — {selectedItem.variant.name} (
            {selectedItem.variant.sku})
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Current On Hand: <strong>{selectedItem.onHand}</strong> • Reserved:{" "}
            <strong>{selectedItem.reserved}</strong> • Available:{" "}
            <strong>{selectedItem.availableStock}</strong>
          </p>

          <form
            onSubmit={form.handleSubmit((v) => stockMutation.mutate(v))}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label>Operation</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  {...form.register("mode")}
                >
                  <option value="ADJUST">Adjust by Delta (+ / −)</option>
                  <option value="SET">Set Exact On-Hand Count</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Movement Type</Label>
                <select
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 text-sm"
                  {...form.register("type")}
                >
                  <option value="RESTOCK">Restock</option>
                  <option value="ADJUSTMENT">Manual Adjustment</option>
                  <option value="RETURN">Customer Return</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label>Quantity (signed for Adjust, ≥0 for Set)</Label>
                <Input
                  type="number"
                  {...form.register("quantity", { valueAsNumber: true })}
                />
              </div>

              <div className="space-y-1.5">
                <Label>Low-Stock Threshold</Label>
                <Input
                  type="number"
                  min={0}
                  {...form.register("lowStockThreshold", { valueAsNumber: true })}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label>Mandatory Audit Reason</Label>
              <Input
                placeholder="e.g. Morning Nuwara Eliya fresh rose delivery (+24 bunches)"
                {...form.register("reason")}
              />
              {form.formState.errors.reason && (
                <p className="text-xs text-destructive">{form.formState.errors.reason.message}</p>
              )}
            </div>

            <div className="flex gap-2">
              <Button type="submit" disabled={stockMutation.isPending}>
                {stockMutation.isPending ? "Applying Transaction…" : "Commit Stock Update"}
              </Button>
              <Button type="button" variant="outline" onClick={() => setSelectedItem(null)}>
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      {/* Search & Filter Bar */}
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
              placeholder="Search SKU, variant, or product name…"
              className="pl-9"
            />
          </div>
          <Button type="submit" variant="outline" size="sm">
            Search
          </Button>
        </form>

        <label className="flex items-center gap-2 text-sm">
          <input
            type="checkbox"
            checked={lowStockOnly}
            onChange={(e) => {
              setLowStockOnly(e.target.checked);
              setPage(1);
            }}
            className="h-4 w-4 rounded accent-primary"
          />
          <span>Low-stock items only</span>
        </label>
      </div>

      {/* Inventory Table */}
      <div className="overflow-hidden rounded-3xl border border-border/80 bg-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/80 bg-muted/50 text-xs uppercase text-muted-foreground">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Product &amp; Variant</th>
                <th className="px-4 py-3">On Hand</th>
                <th className="px-4 py-3">Reserved</th>
                <th className="px-4 py-3">Available</th>
                <th className="px-4 py-3">Alert Level</th>
                <th className="px-4 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/60">
              {items.map((item) => (
                <tr key={item.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs">{item.variant.sku}</td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{item.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.variant.name} • {item.product.category.name}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono">{item.onHand}</td>
                  <td className="px-4 py-3 font-mono text-muted-foreground">{item.reserved}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 font-mono text-xs font-semibold ${
                        item.isOutOfStock
                          ? "bg-destructive/15 text-destructive"
                          : item.isLowStock
                            ? "bg-secondary text-secondary-foreground"
                            : "bg-accent text-accent-foreground"
                      }`}
                    >
                      {item.availableStock}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    ≤ {item.lowStockThreshold}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <div className="inline-flex gap-1.5">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1"
                        onClick={() => openAdjustModal(item)}
                      >
                        <SlidersHorizontal className="h-3.5 w-3.5" />
                        <span>Adjust</span>
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="gap-1"
                        onClick={() =>
                          setHistoryVariantId((prev) =>
                            prev === item.variantId ? null : item.variantId,
                          )
                        }
                      >
                        <History className="h-3.5 w-3.5" />
                        <span>History</span>
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {pagination && pagination.totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-border/70 px-4 py-3 text-xs text-muted-foreground">
            <span>
              Page {pagination.page} of {pagination.totalPages} ({pagination.total} variants)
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

      {/* Stock Movement Audit History */}
      <section className="space-y-4 rounded-3xl border border-border/80 bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-serif text-xl font-medium">Stock Movement Ledger</h3>
            <p className="text-xs text-muted-foreground">
              {historyVariantId
                ? "Showing movements for selected variant"
                : "Recent stock movements across all variants"}
            </p>
          </div>
          {historyVariantId && (
            <Button variant="outline" size="sm" onClick={() => setHistoryVariantId(null)}>
              Show All Variants
            </Button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border/80 text-muted-foreground uppercase">
              <tr>
                <th className="py-2 pr-3">Timestamp</th>
                <th className="py-2 pr-3">Variant</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2 pr-3">Prev → New (Delta)</th>
                <th className="py-2 pr-3">Reason</th>
                <th className="py-2">Actor</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="py-2.5 pr-3 whitespace-nowrap text-muted-foreground">
                    {new Date(m.createdAt).toLocaleString("en-LK")}
                  </td>
                  <td className="py-2.5 pr-3">
                    <span className="font-medium">{m.variant.product.name}</span>{" "}
                    <span className="font-mono text-muted-foreground">({m.variant.sku})</span>
                  </td>
                  <td className="py-2.5 pr-3 font-mono">{m.type}</td>
                  <td className="py-2.5 pr-3 font-mono">
                    {m.previousQuantity} → {m.newQuantity} (
                    {m.adjustmentQuantity >= 0 ? `+${m.adjustmentQuantity}` : m.adjustmentQuantity})
                  </td>
                  <td className="py-2.5 pr-3 text-muted-foreground">{m.reason ?? "—"}</td>
                  <td className="py-2.5 text-muted-foreground">
                    {m.actor ? `${m.actor.firstName} (${m.actor.email})` : "System/Seed"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
