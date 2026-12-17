"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Shield } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/components/providers/app-providers";
import { ApiError } from "@/lib/api-client";
import { loginFormSchema, type LoginFormValues } from "@/lib/validators/auth";

function safeAdminNext(raw: string | null): string {
  if (!raw || !raw.startsWith("/admin") || raw.startsWith("//")) return "/admin/products";
  return raw;
}

function AdminLoginForm() {
  const { adminLogin, user, isAuthenticated, isLoading } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextPath = safeAdminNext(searchParams.get("next"));
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: { email: "", password: "" },
  });

  useEffect(() => {
    if (!isLoading && isAuthenticated && user?.role === "ADMIN") {
      router.replace(nextPath);
    }
  }, [isLoading, isAuthenticated, user, nextPath, router]);

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await adminLogin(values);
      router.replace(nextPath);
    } catch (err) {
      setServerError(
        err instanceof ApiError ? err.message : "Administrator sign-in failed.",
      );
    }
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border/80 bg-card p-8 shadow-xs sm:p-10">
        <div className="text-center">
          <span className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-accent text-accent-foreground">
            <Shield className="h-5 w-5" />
          </span>
          <h1 className="mt-4 font-serif text-3xl font-medium text-foreground">
            Administrator Sign In
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Restricted access for Bloom &amp; Bliss catalog and inventory administrators.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
          <div className="space-y-1.5">
            <Label htmlFor="admin-email">Admin email</Label>
            <Input
              id="admin-email"
              type="email"
              autoComplete="email"
              placeholder="admin@bloomandbliss.local"
              {...register("email")}
            />
            {errors.email && (
              <p className="text-xs text-destructive">{errors.email.message}</p>
            )}
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="admin-password">Password</Label>
            <Input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
            />
            {errors.password && (
              <p className="text-xs text-destructive">{errors.password.message}</p>
            )}
          </div>

          <Button type="submit" className="mt-2 w-full" size="lg" disabled={isSubmitting}>
            {isSubmitting ? "Signing in…" : "Sign in as Administrator"}
          </Button>
        </form>
      </div>
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh]" />}>
      <AdminLoginForm />
    </Suspense>
  );
}
