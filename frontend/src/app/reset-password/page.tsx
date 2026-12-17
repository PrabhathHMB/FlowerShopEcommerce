"use client";

import React, { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import { setAccessToken } from "@/lib/auth-token";
import {
  resetPasswordFormSchema,
  type ResetPasswordFormValues,
} from "@/lib/validators/auth";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ResetPasswordFormValues>({
    resolver: zodResolver(resetPasswordFormSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const resetMutation = useMutation({
    mutationFn: (values: ResetPasswordFormValues) =>
      apiFetch<{ message: string }>("/auth/reset-password", {
        method: "POST",
        body: { token, newPassword: values.newPassword },
        skipAuthRefresh: true,
      }),
    onSuccess: () => {
      setAccessToken(null);
      router.replace("/login?reset=success");
    },
  });

  if (!token) {
    return (
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
        <div className="w-full rounded-3xl border border-border/80 bg-card p-8 text-center shadow-xs">
          <h1 className="font-serif text-2xl font-medium">Missing Reset Link</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This password reset link is incomplete or invalid. Please request a new link.
          </p>
          <Link href="/forgot-password" className="mt-6 block">
            <Button className="w-full">Request new reset link</Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border/80 bg-card p-8 shadow-xs sm:p-10">
        <div className="text-center">
          <p className="text-xs font-medium tracking-widest text-primary uppercase">
            Choose New Password
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-foreground">
            Reset your password
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Use at least 8 characters with uppercase, lowercase, and numbers.
          </p>
        </div>

        {resetMutation.error && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {resetMutation.error instanceof ApiError
              ? resetMutation.error.message
              : "Could not reset password. The link may have expired."}
          </div>
        )}

        <form
          onSubmit={handleSubmit((v) => resetMutation.mutate(v))}
          className="mt-6 space-y-4"
          noValidate
        >
          <div className="space-y-1.5">
            <Label htmlFor="newPassword">New password</Label>
            <Input
              id="newPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.newPassword)}
              {...register("newPassword")}
            />
            {errors.newPassword && (
              <p className="text-xs text-destructive">{errors.newPassword.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input
              id="confirmPassword"
              type="password"
              autoComplete="new-password"
              aria-invalid={Boolean(errors.confirmPassword)}
              {...register("confirmPassword")}
            />
            {errors.confirmPassword && (
              <p className="text-xs text-destructive">{errors.confirmPassword.message}</p>
            )}
          </div>

          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={resetMutation.isPending}
          >
            {resetMutation.isPending ? "Updating password…" : "Update password"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
