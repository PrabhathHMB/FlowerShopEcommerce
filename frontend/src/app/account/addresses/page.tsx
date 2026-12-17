"use client";

import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, MapPin, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CustomerAddress } from "@/lib/types/auth";
import { addressFormSchema, type AddressFormValues } from "@/lib/validators/auth";

const ADDRESSES_KEY = ["customer", "addresses"] as const;

export default function AccountAddressesPage() {
  const queryClient = useQueryClient();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const addressesQuery = useQuery({
    queryKey: ADDRESSES_KEY,
    queryFn: async () => {
      const res = await apiFetch<{ addresses: CustomerAddress[] }>("/addresses");
      return res.addresses;
    },
  });

  const form = useForm<AddressFormValues>({
    resolver: zodResolver(addressFormSchema),
    defaultValues: {
      label: "",
      type: "SHIPPING",
      recipientName: "",
      phone: "",
      line1: "",
      line2: "",
      city: "",
      district: "",
      province: "",
      postalCode: "",
      isDefault: false,
    },
  });

  const resetAndClose = () => {
    form.reset({
      label: "",
      type: "SHIPPING",
      recipientName: "",
      phone: "",
      line1: "",
      line2: "",
      city: "",
      district: "",
      province: "",
      postalCode: "",
      isDefault: false,
    });
    setEditingId(null);
    setShowForm(false);
  };

  const saveMutation = useMutation({
    mutationFn: (values: AddressFormValues) => {
      const payload = {
        label: values.label ? values.label : null,
        type: values.type,
        recipientName: values.recipientName,
        phone: values.phone,
        line1: values.line1,
        line2: values.line2 ? values.line2 : null,
        city: values.city,
        district: values.district ? values.district : null,
        province: values.province ? values.province : null,
        postalCode: values.postalCode ? values.postalCode : null,
        country: "Sri Lanka",
        isDefault: values.isDefault,
      };
      if (editingId) {
        return apiFetch<{ address: CustomerAddress }>(`/addresses/${editingId}`, {
          method: "PATCH",
          body: payload,
        });
      }
      return apiFetch<{ address: CustomerAddress }>("/addresses", {
        method: "POST",
        body: payload,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
      queryClient.invalidateQueries({ queryKey: ["customer", "details"] });
      resetAndClose();
    },
  });

  const setDefaultMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ address: CustomerAddress }>(`/addresses/${id}/default`, {
        method: "PATCH",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
      queryClient.invalidateQueries({ queryKey: ["customer", "details"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) =>
      apiFetch<{ message: string }>(`/addresses/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ADDRESSES_KEY });
      queryClient.invalidateQueries({ queryKey: ["customer", "details"] });
    },
  });

  const startEdit = (addr: CustomerAddress) => {
    setEditingId(addr.id);
    form.reset({
      label: addr.label ?? "",
      type: addr.type,
      recipientName: addr.recipientName,
      phone: addr.phone,
      line1: addr.line1,
      line2: addr.line2 ?? "",
      city: addr.city,
      district: addr.district ?? "",
      province: addr.province ?? "",
      postalCode: addr.postalCode ?? "",
      isDefault: addr.isDefault,
    });
    setShowForm(true);
  };

  const addresses = addressesQuery.data ?? [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="font-serif text-2xl font-medium">Saved Sri Lankan Addresses</h2>
          <p className="text-sm text-muted-foreground">
            Manage delivery and billing destinations for faster checkout.
          </p>
        </div>

        {!showForm && (
          <Button
            onClick={() => {
              resetAndClose();
              setShowForm(true);
            }}
            className="gap-1.5"
          >
            <Plus className="h-4 w-4" />
            <span>Add address</span>
          </Button>
        )}
      </div>

      {showForm && (
        <section className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <h3 className="font-serif text-xl font-medium">
            {editingId ? "Edit Address" : "New Address"}
          </h3>

          {saveMutation.error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
            >
              {saveMutation.error instanceof ApiError
                ? saveMutation.error.message
                : "Could not save address."}
            </div>
          )}

          <form
            onSubmit={form.handleSubmit((v) => saveMutation.mutate(v))}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="space-y-1.5">
                <Label htmlFor="addr-label">Label (optional)</Label>
                <Input id="addr-label" placeholder="Home, Office…" {...form.register("label")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-type">Address purpose</Label>
                <select
                  id="addr-type"
                  className="flex h-9 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-xs"
                  {...form.register("type")}
                >
                  <option value="SHIPPING">Shipping</option>
                  <option value="BILLING">Billing</option>
                  <option value="BOTH">Shipping &amp; Billing</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-phone">Recipient phone</Label>
                <Input id="addr-phone" placeholder="077 123 4567" {...form.register("phone")} />
                {form.formState.errors.phone && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.phone.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="addr-recipient">Recipient full name</Label>
              <Input
                id="addr-recipient"
                placeholder="Nimali Perera"
                {...form.register("recipientName")}
              />
              {form.formState.errors.recipientName && (
                <p className="text-xs text-destructive">
                  {form.formState.errors.recipientName.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="addr-line1">Address line 1</Label>
                <Input
                  id="addr-line1"
                  placeholder="No. 42, Flower Road"
                  {...form.register("line1")}
                />
                {form.formState.errors.line1 && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.line1.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-line2">Address line 2 (optional)</Label>
                <Input
                  id="addr-line2"
                  placeholder="Cinnamon Gardens"
                  {...form.register("line2")}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-4">
              <div className="space-y-1.5">
                <Label htmlFor="addr-city">City</Label>
                <Input id="addr-city" placeholder="Colombo" {...form.register("city")} />
                {form.formState.errors.city && (
                  <p className="text-xs text-destructive">
                    {form.formState.errors.city.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-district">District</Label>
                <Input id="addr-district" placeholder="Colombo" {...form.register("district")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-province">Province</Label>
                <Input id="addr-province" placeholder="Western" {...form.register("province")} />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="addr-postal">Postal code</Label>
                <Input id="addr-postal" placeholder="00700" {...form.register("postalCode")} />
              </div>
            </div>

            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-4 w-4 rounded border-input accent-primary"
                {...form.register("isDefault")}
              />
              <span>Set as my default address for this purpose</span>
            </label>

            <div className="flex flex-wrap gap-2 pt-2">
              <Button type="submit" disabled={saveMutation.isPending}>
                {saveMutation.isPending ? "Saving…" : editingId ? "Update address" : "Save address"}
              </Button>
              <Button type="button" variant="outline" onClick={resetAndClose}>
                Cancel
              </Button>
            </div>
          </form>
        </section>
      )}

      {addressesQuery.isLoading ? (
        <div className="rounded-3xl border border-border/80 bg-card p-8 text-center text-sm text-muted-foreground">
          Loading saved addresses…
        </div>
      ) : addresses.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-border bg-card p-12 text-center">
          <MapPin className="mx-auto h-7 w-7 text-muted-foreground" />
          <p className="mt-3 font-serif text-xl font-medium">No saved addresses yet</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Add your home, office, or recipient address in Sri Lanka.
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {addresses.map((addr) => (
            <article
              key={addr.id}
              className="flex flex-col justify-between rounded-3xl border border-border/80 bg-card p-6"
            >
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium text-foreground">
                    {addr.label || addr.recipientName}
                  </span>
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs text-muted-foreground">
                    {addr.type}
                  </span>
                  {addr.isDefault && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-0.5 text-xs font-medium text-accent-foreground">
                      <Check className="h-3 w-3" /> Default
                    </span>
                  )}
                </div>

                <p className="mt-3 text-sm font-medium text-foreground">{addr.recipientName}</p>
                <p className="mt-0.5 text-sm text-muted-foreground">
                  {addr.line1}
                  {addr.line2 ? `, ${addr.line2}` : ""}
                </p>
                <p className="text-sm text-muted-foreground">
                  {addr.city}
                  {addr.district ? `, ${addr.district}` : ""}
                  {addr.postalCode ? ` ${addr.postalCode}` : ""}
                </p>
                <p className="text-sm text-muted-foreground">{addr.country}</p>
                <p className="mt-1 text-xs text-muted-foreground">{addr.phone}</p>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-border/60 pt-4">
                <Button variant="outline" size="sm" onClick={() => startEdit(addr)}>
                  Edit
                </Button>
                {!addr.isDefault && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setDefaultMutation.mutate(addr.id)}
                    disabled={setDefaultMutation.isPending}
                  >
                    Set default
                  </Button>
                )}
                <Button
                  variant="ghost"
                  size="sm"
                  className="ml-auto text-destructive hover:text-destructive"
                  onClick={() => deleteMutation.mutate(addr.id)}
                  disabled={deleteMutation.isPending}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
