
// FIX: Add UserRole enum to define user roles.
export enum UserRole {
  ADMIN = 'admin',
  USER = 'user'
}

export interface User {
  id: number;
  username: string;
  password?: string; // Should not be stored in plaintext in a real app
  // FIX: Add role property to User interface.
  role: UserRole;
}

export interface Product {
  id: number;
  name: string;
  sku: string;
  category: string;
  stock: number;
  purchasePrice: number;
  sellingPrice: number;
  image?: string; // Base64 string of the product image
}

export enum CustomerStatus {
  ACTIVE = 'active',
  BLOCKED = 'blocked'
}

export interface Customer {
  id: number;
  name: string;
  email: string;
  phone: string;
  status: CustomerStatus;
}

export interface SaleItem {
  productId: number;
  quantity: number;
  unitPrice: number; // selling price at time of sale
  unitCost: number; // purchase price at time of sale
  name?: string; // Snapshotted product name
  sku?: string;  // Snapshotted product SKU
}

export enum SaleStatus {
  PENDING = 'Pending',
  COMPLETED = 'Completed',
  CANCELLED = 'Cancelled'
}

export interface AuditLogEntry {
  date: string;
  user: string;
  action: string;
  details: string;
}

export interface Sale {
  id: number;
  customerId: number;
  date: string; // ISO string
  items: SaleItem[];
  total: number;
  discount?: number;
  totalCost: number;
  profit: number;
  status: SaleStatus;
  paidAmount?: number;
  notes?: string; // Added notes field
  logs?: AuditLogEntry[];
}

// Added Activity interface for the Activity Log feature
export interface Activity {
  id: number;
  date: string;
  username: string;
  module: string;
  action: string;
  description: string;
}

// FIX: Add 'Users' and 'Settings' to the Page type to allow navigation to these pages.
// Restored 'Sales' to Page type
// Added 'ActivityLog' to Page type
export type Page = 'Dashboard' | 'Inventory' | 'Customers' | 'Reports' | 'Users' | 'Settings' | 'Sales' | 'ActivityLog';
