import type { ApiResponse } from '../types/auth.types';
import type { PaymentMethod } from '../types/landlord';
import { api } from './api';

/** A rent month (`label` is `YYYY-MM`) or a repair (`label` is the ticket title). */
interface TenantPaymentTarget {
  id: string;
  kind: 'rent' | 'repair';
  label: string;
  buildingName: string;
  unitNumber: string;
}

export interface TenantBill extends TenantPaymentTarget {
  dueDate: string | null;
  baseAmount: number;
  lateFee: number;
  amountPaid: number;
  balance: number;
  isOverdue: boolean;
}

export interface TenantPayment extends TenantPaymentTarget {
  amount: number;
  method: PaymentMethod | null;
  paidAt: string | null;
}

export interface TenantPayments {
  bills: TenantBill[];
  payments: TenantPayment[];
}

export async function fetchTenantPayments(): Promise<TenantPayments> {
  const response = await api.get<ApiResponse<TenantPayments>>(
    '/tenant/payments'
  );
  return response.data.data;
}
