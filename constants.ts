
import { Product, Customer, Sale, User, CustomerStatus, UserRole, SaleStatus } from './types';

export const INITIAL_PRODUCTS: Product[] = [
  { id: 1, name: 'Cherry Balls', sku: 'CN-001', category: 'Candy', stock: 90, purchasePrice: 90, sellingPrice: 100 },
  { id: 2, name: 'Rinx', sku: 'SN-001', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 3, name: 'Dip n Dip', sku: 'CN-002', category: 'Candy', stock: 100, purchasePrice: 15, sellingPrice: 25 },
  { id: 4, name: 'China Stick', sku: 'SN-002', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 5, name: 'Zee Best', sku: 'SN-003', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 6, name: 'Dane Pe Dana', sku: 'SN-004', category: 'Snacks', stock: 100, purchasePrice: 5, sellingPrice: 10 },
  { id: 7, name: 'Tampo', sku: 'SN-005', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 8, name: 'Junoon', sku: 'SN-006', category: 'Snacks', stock: 100, purchasePrice: 20, sellingPrice: 30 },
  { id: 9, name: 'Sholay', sku: 'SN-007', category: 'Snacks', stock: 100, purchasePrice: 20, sellingPrice: 30 },
  { id: 10, name: 'Makhan Malai', sku: 'CN-003', category: 'Candy', stock: 100, purchasePrice: 5, sellingPrice: 10 },
  { id: 11, name: 'Gol Gappa', sku: 'SN-008', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 12, name: 'Cartoon Networld', sku: 'SN-009', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 13, name: 'Yoyo', sku: 'SN-010', category: 'Snacks', stock: 100, purchasePrice: 5, sellingPrice: 10 },
  { id: 14, name: 'Roly Poly', sku: 'SN-011', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 15, name: 'Ringo', sku: 'SN-012', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 16, name: 'Karachi Biryani', sku: 'SN-013', category: 'Snacks', stock: 100, purchasePrice: 20, sellingPrice: 40 },
  { id: 17, name: 'Deg Biryani', sku: 'SN-014', category: 'Snacks', stock: 100, purchasePrice: 20, sellingPrice: 40 },
  { id: 18, name: 'Crocky', sku: 'SN-015', category: 'Snacks', stock: 100, purchasePrice: 15, sellingPrice: 30 },
  { id: 19, name: 'Mutter Pulao', sku: 'SN-016', category: 'Snacks', stock: 100, purchasePrice: 15, sellingPrice: 30 },
  { id: 20, name: 'Popstar', sku: 'SN-017', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 21, name: 'Popstar Green', sku: 'SN-018', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 22, name: 'Fry O', sku: 'SN-019', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 23, name: 'Chatpat', sku: 'SN-020', category: 'Snacks', stock: 100, purchasePrice: 5, sellingPrice: 10 },
  { id: 24, name: 'Warey', sku: 'SN-021', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
  { id: 25, name: 'Zic Zac', sku: 'SN-022', category: 'Snacks', stock: 100, purchasePrice: 10, sellingPrice: 20 },
];

export const INITIAL_CUSTOMERS: Customer[] = [
  { id: 1, name: 'Alice Johnson', email: 'alice@example.com', phone: '123-456-7890', status: CustomerStatus.ACTIVE },
  { id: 2, name: 'Bob Smith', email: 'bob@example.com', phone: '234-567-8901', status: CustomerStatus.ACTIVE },
  { id: 3, name: 'Charlie Brown', email: 'charlie@example.com', phone: '345-678-9012', status: CustomerStatus.BLOCKED },
  { id: 4, name: 'Diana Prince', email: 'diana@example.com', phone: '456-789-0123', status: CustomerStatus.ACTIVE },
];

export const INITIAL_SALES: Sale[] = [];

export const INITIAL_USERS: User[] = [
  { id: 1, username: 'admin', password: 'password', role: UserRole.ADMIN },
  { id: 2, username: 'user', password: 'password', role: UserRole.USER },
];
