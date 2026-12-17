import { z } from "zod";

const slPhoneRegex = /^(?:\+94|0094|94|0)(?:7[01245678]\d{7}|[1-689]\d{8})$/;

export const slPhoneField = z
  .string()
  .trim()
  .refine((v) => slPhoneRegex.test(v.replace(/[\s\-().]/g, "")), {
    message: "Enter a valid Sri Lankan phone number (e.g. 077 123 4567)",
  });

export const passwordField = z
  .string()
  .min(8, "At least 8 characters")
  .max(128, "At most 128 characters")
  .regex(/[a-z]/, "Include a lowercase letter")
  .regex(/[A-Z]/, "Include an uppercase letter")
  .regex(/[0-9]/, "Include a number");

export const registerFormSchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(80),
    lastName: z.string().trim().min(1, "Last name is required").max(80),
    email: z.string().trim().email("Enter a valid email address"),
    phone: z.union([slPhoneField, z.literal("")]).optional(),
    password: passwordField,
    confirmPassword: z.string().min(1, "Please confirm your password"),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export const forgotPasswordFormSchema = z.object({
  email: z.string().trim().email("Enter a valid email address"),
});

export const resetPasswordFormSchema = z
  .object({
    newPassword: passwordField,
    confirmPassword: z.string().min(1, "Please confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const profileFormSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(80),
  lastName: z.string().trim().min(1, "Last name is required").max(80),
  phone: z.union([slPhoneField, z.literal("")]),
});

export const changePasswordFormSchema = z
  .object({
    currentPassword: z.string().min(1, "Current password is required"),
    newPassword: passwordField,
    confirmPassword: z.string().min(1, "Confirm your new password"),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  })
  .refine((d) => d.currentPassword !== d.newPassword, {
    message: "New password must differ from current password",
    path: ["newPassword"],
  });

export const addressFormSchema = z.object({
  label: z.string().trim().max(60).optional(),
  type: z.enum(["SHIPPING", "BILLING", "BOTH"]),
  recipientName: z.string().trim().min(1, "Recipient name is required").max(120),
  phone: slPhoneField,
  line1: z.string().trim().min(2, "Address line 1 is required").max(190),
  line2: z.string().trim().max(190).optional(),
  city: z.string().trim().min(2, "City is required").max(100),
  district: z.string().trim().max(100).optional(),
  province: z.string().trim().max(100).optional(),
  postalCode: z.string().trim().max(20).optional(),
  isDefault: z.boolean(),
});

export type RegisterFormValues = z.infer<typeof registerFormSchema>;
export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
export type ProfileFormValues = z.infer<typeof profileFormSchema>;
export type ChangePasswordFormValues = z.infer<typeof changePasswordFormSchema>;
export type AddressFormValues = z.infer<typeof addressFormSchema>;
