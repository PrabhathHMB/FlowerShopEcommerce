export type Role = "CUSTOMER" | "ADMIN";

export interface PublicUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  role: Role;
  isActive: boolean;
  emailVerifiedAt: string | null;
  lastLoginAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSessionResponse {
  user: PublicUser;
  accessToken: string;
  expiresIn: string;
}

export type AddressType = "SHIPPING" | "BILLING" | "BOTH";

export interface CustomerAddress {
  id: string;
  label: string | null;
  type: AddressType;
  recipientName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  district: string | null;
  province: string | null;
  postalCode: string | null;
  country: string;
  isDefault: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CustomerDetails {
  user: PublicUser;
  summary: {
    addressCount: number;
    orderCount: number;
    wishlistCount: number;
    unreadNotificationCount: number;
  };
  defaultAddresses: {
    shippingId: string | null;
    billingId: string | null;
  };
}
