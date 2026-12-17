"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AUTH_QUERY_KEY, useAuth } from "@/components/providers/app-providers";
import { apiFetch, ApiError } from "@/lib/api-client";
import type { CustomerDetails, PublicUser } from "@/lib/types/auth";
import {
  changePasswordFormSchema,
  profileFormSchema,
  type ChangePasswordFormValues,
  type ProfileFormValues,
} from "@/lib/validators/auth";

export default function AccountProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [profileNotice, setProfileNotice] = useState<string | null>(null);
  const [passwordNotice, setPasswordNotice] = useState<string | null>(null);

  const detailsQuery = useQuery({
    queryKey: ["customer", "details"],
    queryFn: () => apiFetch<CustomerDetails>("/users/me/details"),
  });

  const profileForm = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      firstName: user?.firstName ?? "",
      lastName: user?.lastName ?? "",
      phone: user?.phone ?? "",
    },
  });

  useEffect(() => {
    if (user) {
      profileForm.reset({
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone ?? "",
      });
    }
  }, [user, profileForm]);

  const updateProfileMutation = useMutation({
    mutationFn: (values: ProfileFormValues) =>
      apiFetch<{ user: PublicUser }>("/users/me/profile", {
        method: "PATCH",
        body: {
          firstName: values.firstName,
          lastName: values.lastName,
          phone: values.phone ? values.phone : null,
        },
      }),
    onSuccess: (data) => {
      queryClient.setQueryData(AUTH_QUERY_KEY, data.user);
      queryClient.invalidateQueries({ queryKey: ["customer", "details"] });
      setProfileNotice("Profile saved.");
    },
  });

  const passwordForm = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordFormSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmPassword: "",
    },
  });

  const changePasswordMutation = useMutation({
    mutationFn: (values: ChangePasswordFormValues) =>
      apiFetch<{ message: string }>("/users/me/password", {
        method: "POST",
        body: {
          currentPassword: values.currentPassword,
          newPassword: values.newPassword,
        },
      }),
    onSuccess: (data) => {
      setPasswordNotice(data.message);
      passwordForm.reset();
    },
  });

  const summary = detailsQuery.data?.summary;

  return (
    <div className="space-y-8">
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-border/80 bg-card p-5">
          <p className="text-xs text-muted-foreground">Saved Addresses</p>
          <p className="mt-1 font-serif text-2xl font-medium">
            {summary ? summary.addressCount : "—"}
          </p>
          <Link
            href="/account/addresses"
            className="mt-2 inline-block text-xs font-medium text-primary hover:underline"
          >
            Manage addresses →
          </Link>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5">
          <p className="text-xs text-muted-foreground">Orders Placed</p>
          <p className="mt-1 font-serif text-2xl font-medium">
            {summary ? summary.orderCount : "—"}
          </p>
        </div>

        <div className="rounded-2xl border border-border/80 bg-card p-5">
          <p className="text-xs text-muted-foreground">Account Email</p>
          <p className="mt-1 truncate text-sm font-medium">{user?.email}</p>
          <p className="mt-1 text-xs text-muted-foreground">Role: {user?.role}</p>
        </div>
      </section>

      <div className="grid gap-8 lg:grid-cols-2">
        <section className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-medium">Personal Details</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Update your name and primary Sri Lankan contact phone number.
          </p>

          {profileNotice && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-primary/25 bg-accent/50 px-4 py-2.5 text-sm text-accent-foreground"
            >
              {profileNotice}
            </div>
          )}

          {updateProfileMutation.error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
            >
              {updateProfileMutation.error instanceof ApiError
                ? updateProfileMutation.error.message
                : "Could not update profile."}
            </div>
          )}

          <form
            onSubmit={profileForm.handleSubmit((v) => {
              setProfileNotice(null);
              updateProfileMutation.mutate(v);
            })}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="profile-firstName">First name</Label>
                <Input id="profile-firstName" {...profileForm.register("firstName")} />
                {profileForm.formState.errors.firstName && (
                  <p className="text-xs text-destructive">
                    {profileForm.formState.errors.firstName.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="profile-lastName">Last name</Label>
                <Input id="profile-lastName" {...profileForm.register("lastName")} />
                {profileForm.formState.errors.lastName && (
                  <p className="text-xs text-destructive">
                    {profileForm.formState.errors.lastName.message}
                  </p>
                )}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="profile-phone">Phone number</Label>
              <Input
                id="profile-phone"
                placeholder="077 123 4567"
                {...profileForm.register("phone")}
              />
              {profileForm.formState.errors.phone && (
                <p className="text-xs text-destructive">
                  {profileForm.formState.errors.phone.message}
                </p>
              )}
            </div>

            <Button type="submit" disabled={updateProfileMutation.isPending}>
              {updateProfileMutation.isPending ? "Saving…" : "Save profile"}
            </Button>
          </form>
        </section>

        <section className="rounded-3xl border border-border/80 bg-card p-6 sm:p-8">
          <h2 className="font-serif text-2xl font-medium">Change Password</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            Changing your password signs out other active devices while keeping this session active.
          </p>

          {passwordNotice && (
            <div
              role="status"
              className="mt-4 rounded-xl border border-primary/25 bg-accent/50 px-4 py-2.5 text-sm text-accent-foreground"
            >
              {passwordNotice}
            </div>
          )}

          {changePasswordMutation.error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-2.5 text-sm text-destructive"
            >
              {changePasswordMutation.error instanceof ApiError
                ? changePasswordMutation.error.message
                : "Could not change password."}
            </div>
          )}

          <form
            onSubmit={passwordForm.handleSubmit((v) => {
              setPasswordNotice(null);
              changePasswordMutation.mutate(v);
            })}
            className="mt-5 space-y-4"
            noValidate
          >
            <div className="space-y-1.5">
              <Label htmlFor="currentPassword">Current password</Label>
              <Input
                id="currentPassword"
                type="password"
                autoComplete="current-password"
                {...passwordForm.register("currentPassword")}
              />
              {passwordForm.formState.errors.currentPassword && (
                <p className="text-xs text-destructive">
                  {passwordForm.formState.errors.currentPassword.message}
                </p>
              )}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="newPassword">New password</Label>
                <Input
                  id="newPassword"
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register("newPassword")}
                />
                {passwordForm.formState.errors.newPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.newPassword.message}
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="confirmNewPassword">Confirm password</Label>
                <Input
                  id="confirmNewPassword"
                  type="password"
                  autoComplete="new-password"
                  {...passwordForm.register("confirmPassword")}
                />
                {passwordForm.formState.errors.confirmPassword && (
                  <p className="text-xs text-destructive">
                    {passwordForm.formState.errors.confirmPassword.message}
                  </p>
                )}
              </div>
            </div>

            <Button type="submit" variant="outline" disabled={changePasswordMutation.isPending}>
              {changePasswordMutation.isPending ? "Updating…" : "Update password"}
            </Button>
          </form>
        </section>
      </div>
    </div>
  );
}
