"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { apiFetch, ApiError } from "@/lib/api-client";
import {
  forgotPasswordFormSchema,
  type ForgotPasswordFormValues,
} from "@/lib/validators/auth";

export default function ForgotPasswordPage() {
  const [submittedMessage, setSubmittedMessage] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<ForgotPasswordFormValues>({
    resolver: zodResolver(forgotPasswordFormSchema),
    defaultValues: { email: "" },
  });

  const forgotMutation = useMutation({
    mutationFn: (values: ForgotPasswordFormValues) =>
      apiFetch<{ message: string }>("/auth/forgot-password", {
        method: "POST",
        body: values,
        skipAuthRefresh: true,
      }),
    onSuccess: (data) => {
      setSubmittedMessage(data.message);
    },
  });

  const onSubmit = (values: ForgotPasswordFormValues) => {
    setSubmittedMessage(null);
    forgotMutation.mutate(values);
  };

  return (
    <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-3xl border border-border/80 bg-card p-8 shadow-xs sm:p-10">
        <div className="text-center">
          <p className="text-xs font-medium tracking-widest text-primary uppercase">
            Account Recovery
          </p>
          <h1 className="mt-2 font-serif text-3xl font-medium text-foreground">
            Forgot your password?
          </h1>
          <p className="mt-2 text-sm text-muted-foreground">
            Enter your email address and we&apos;ll send you a secure password reset link.
          </p>
        </div>

        {submittedMessage ? (
          <div className="mt-6 space-y-4">
            <div
              role="status"
              className="rounded-xl border border-primary/25 bg-accent/50 px-4 py-3.5 text-sm text-accent-foreground"
            >
              {submittedMessage}
            </div>
            <Link href="/login" className="block">
              <Button variant="outline" className="w-full">
                Return to sign in
              </Button>
            </Link>
          </div>
        ) : (
          <>
            {forgotMutation.error && (
              <div
                role="alert"
                className="mt-6 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
              >
                {forgotMutation.error instanceof ApiError
                  ? forgotMutation.error.message
                  : "Unable to send reset request. Please try again."}
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="mt-6 space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  type="email"
                  autoComplete="email"
                  placeholder="you@example.lk"
                  aria-invalid={Boolean(errors.email)}
                  {...register("email")}
                />
                {errors.email && (
                  <p className="text-xs text-destructive">{errors.email.message}</p>
                )}
              </div>

              <Button
                type="submit"
                className="w-full"
                size="lg"
                disabled={forgotMutation.isPending}
              >
                {forgotMutation.isPending ? "Sending link…" : "Send reset instructions"}
              </Button>
            </form>

            <p className="mt-6 text-center text-sm text-muted-foreground">
              Remembered your password?{" "}
              <Link href="/login" className="font-medium text-primary hover:underline">
                Sign in
              </Link>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
