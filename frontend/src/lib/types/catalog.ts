export type ProductStatus = "DRAFT" | "ACTIVE" | "ARCHIVED";

export interface AdminCategory {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  imageUrl: string | null;
  imagePublicId: string | null;
  isActive: boolean;
  sortOrder: number;
  productCount: number;
  totalProductCount: number;
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductImageItem {
  id: string;
  productId?: string;
  url: string;
  publicId?: string | null;
  alt: string | null;
  sortOrder: number;
  isPrimary: boolean;
  createdAt?: string;
}

export interface AdminVariantInventory {
  id: string;
  onHand: number;
  reserved: number;
  availableStock: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  updatedAt: string;
}

export interface AdminProductVariant {
  id: string;
  productId: string;
  name: string;
  sku: string;
  description: string | null;
  price: number;
  compareAtPrice: number | null;
  isActive: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
  inventory: AdminVariantInventory | null;
}

export interface AdminProduct {
  id: string;
  name: string;
  slug: string;
  sku: string | null;
  categoryId: string;
  category: {
    id: string;
    name: string;
    slug: string;
    isActive: boolean;
  };
  shortDescription: string | null;
  description: string;
  seoTitle: string | null;
  seoDescription: string | null;
  basePrice: number;
  currency: string;
  status: ProductStatus;
  isAvailable: boolean;
  isFeatured: boolean;
  soldCount: number;
  avgRating: number;
  reviewCount: number;
  totalAvailableStock: number;
  images: ProductImageItem[];
  variants: AdminProductVariant[];
  deletedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryItemDto {
  id: string;
  variantId: string;
  onHand: number;
  reserved: number;
  availableStock: number;
  lowStockThreshold: number;
  isLowStock: boolean;
  isOutOfStock: boolean;
  version: number;
  updatedAt: string;
  variant: {
    id: string;
    name: string;
    sku: string;
    price: number;
    isActive: boolean;
  };
  product: {
    id: string;
    name: string;
    slug: string;
    sku: string | null;
    status: ProductStatus;
    isAvailable: boolean;
    categoryId: string;
    category: { id: string; name: string; slug: string };
  };
}

export interface StockMovementDto {
  id: string;
  inventoryId: string;
  variantId: string;
  type: string;
  previousQuantity: number;
  newQuantity: number;
  adjustmentQuantity: number;
  previousReserved: number;
  newReserved: number;
  reservedDelta: number;
  reason: string | null;
  orderId: string | null;
  actorId: string | null;
  actor: {
    id: string;
    email: string;
    firstName: string;
    lastName: string;
  } | null;
  variant: {
    id: string;
    name: string;
    sku: string;
    product: { id: string; name: string; slug: string };
  };
  createdAt: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPrevPage: boolean;
}
