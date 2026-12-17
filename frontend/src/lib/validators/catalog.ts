import { z } from "zod";

const slugOptional = z
  .string()
  .trim()
  .toLowerCase()
  .refine(
    (v) => v === "" || (/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(v) && v.length >= 2),
    "Use lowercase letters, numbers, and hyphens only (min 2 chars)",
  );

const skuOptional = z
  .string()
  .trim()
  .refine(
    (v) => v === "" || (/^[A-Za-z0-9._-]+$/.test(v) && v.length >= 2),
    "SKU must be at least 2 characters (letters, numbers, -, _, .)",
  );

export const categoryFormSchema = z.object({
  name: z.string().trim().min(2, "Category name is required").max(120),
  slug: slugOptional,
  description: z.string().trim().max(2000),
  imageUrl: z
    .string()
    .trim()
    .refine((v) => v === "" || /^https?:\/\/.+/.test(v), "Enter a valid URL or leave blank"),
  sortOrder: z.number().int().min(0).max(10000),
  isActive: z.boolean(),
});

export const variantFormItemSchema = z.object({
  name: z.string().trim().min(1, "Variant name is required").max(120),
  sku: z
    .string()
    .trim()
    .min(2, "Variant SKU is required")
    .max(80)
    .regex(/^[A-Za-z0-9._-]+$/, "Invalid SKU characters"),
  description: z.string().trim().max(500),
  price: z.number().min(0, "Price must be 0 or greater"),
  compareAtPrice: z.string().trim(),
  isActive: z.boolean(),
  initialStock: z.number().int().min(0, "Stock cannot be negative"),
  lowStockThreshold: z.number().int().min(0),
});

export const createProductFormSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(180),
  slug: slugOptional,
  sku: skuOptional,
  categoryId: z.string().uuid("Please select a category"),
  shortDescription: z.string().trim().max(500),
  description: z.string().trim().min(5, "Full description is required").max(20000),
  seoTitle: z.string().trim().max(190),
  seoDescription: z.string().trim().max(320),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
  variants: z.array(variantFormItemSchema).min(1, "Add at least one bouquet variant"),
});

export const updateProductFormSchema = z.object({
  name: z.string().trim().min(2, "Product name is required").max(180),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(2)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Invalid slug"),
  sku: skuOptional,
  categoryId: z.string().uuid("Please select a category"),
  shortDescription: z.string().trim().max(500),
  description: z.string().trim().min(5, "Full description is required").max(20000),
  seoTitle: z.string().trim().max(190),
  seoDescription: z.string().trim().max(320),
  status: z.enum(["DRAFT", "ACTIVE", "ARCHIVED"]),
  isAvailable: z.boolean(),
  isFeatured: z.boolean(),
});

export const stockAdjustFormSchema = z.object({
  mode: z.enum(["ADJUST", "SET"]),
  type: z.enum(["RESTOCK", "ADJUSTMENT", "RETURN"]),
  quantity: z.number().int(),
  lowStockThreshold: z.number().int().min(0).max(10000),
  reason: z.string().trim().min(3, "Enter a brief audit reason (min 3 chars)").max(255),
});

export type CategoryFormValues = z.infer<typeof categoryFormSchema>;
export type CreateProductFormValues = z.infer<typeof createProductFormSchema>;
export type UpdateProductFormValues = z.infer<typeof updateProductFormSchema>;
export type VariantFormItemValues = z.infer<typeof variantFormItemSchema>;
export type StockAdjustFormValues = z.infer<typeof stockAdjustFormSchema>;
