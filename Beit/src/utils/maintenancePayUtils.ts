import type {
  MaintenancePayItem,
  MaintenancePaymentFormErrors,
  MaintenancePaymentFormValues,
  TicketPriority,
  TicketStatus,
} from '../types/landlord';

/** Maps `TicketStatus` to an English or Arabic label. */
export function getTicketStatusLabel(status: TicketStatus, isRtl: boolean): string {
  if (isRtl) {
    switch (status) {
      case 'open':
        return 'مفتوح';
      case 'assigned':
        return 'معيّن لفني';
      case 'in_progress':
        return 'قيد التنفيذ';
      case 'resolved':
        return 'تم الإصلاح';
      case 'closed':
        return 'مغلق';
      case 'reopened':
        return 'أُعيد فتحه';
    }
  }
  switch (status) {
    case 'open':
      return 'Open';
    case 'assigned':
      return 'Assigned';
    case 'in_progress':
      return 'In progress';
    case 'resolved':
      return 'Resolved';
    case 'closed':
      return 'Closed';
    case 'reopened':
      return 'Reopened';
  }
}

/** Maps `TicketPriority` to an English or Arabic label. */
export function getTicketPriorityLabel(
  priority: TicketPriority,
  isRtl: boolean
): string {
  if (isRtl) {
    switch (priority) {
      case 'low':
        return 'منخفضة';
      case 'medium':
        return 'متوسطة';
      case 'high':
        return 'عالية';
      case 'urgent':
        return 'عاجلة';
    }
  }
  switch (priority) {
    case 'low':
      return 'Low';
    case 'medium':
      return 'Medium';
    case 'high':
      return 'High';
    case 'urgent':
      return 'Urgent';
  }
}

/** Validates the Record Maintenance Payment modal form. */
export function validateMaintenancePaymentForm(
  values: MaintenancePaymentFormValues,
  isRtl: boolean
): MaintenancePaymentFormErrors {
  const errors: MaintenancePaymentFormErrors = {};
  const numericCost = Number(values.repairCost);

  if (!values.repairCost.trim() || Number.isNaN(numericCost) || numericCost <= 0) {
    errors.repairCost = isRtl
      ? 'أدخل تكلفة إصلاح أكبر من صفر.'
      : 'Enter a repair price greater than zero.';
  }

  if (!values.paidAt) {
    errors.paidAt = isRtl ? 'حدد تاريخ الدفع.' : 'Select a payment date.';
  }

  return errors;
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/** Whether the tenant has paid for a repair. */
export function getPaidLabel(paid: boolean, isRtl: boolean): string {
  if (paid) return isRtl ? 'مدفوع' : 'Paid';
  return isRtl ? 'غير مدفوع' : 'Not paid';
}

/** Exports visible maintenance payment records as a UTF-8 CSV download. */
export function exportMaintenancePayCsv(items: MaintenancePayItem[], isRtl: boolean): void {
  const headers = isRtl
    ? ['الإصلاح', 'الفئة', 'المبنى', 'الوحدة', 'المستأجر', 'الفني', 'حالة الإصلاح', 'سعر الإصلاح (USD)', 'غرامة التأخير (USD)', 'المجموع (USD)', 'الدفع', 'تاريخ الدفع']
    : [
    'Repair',
    'Category',
    'Building',
    'Unit',
    'Tenant',
    'Technician',
    'Repair status',
    'Repair price (USD)',
    'Late fee (USD)',
    'Total (USD)',
    'Payment status',
    'Paid at',
  ];

  const rows = items.map((item) => [
    item.title,
    isRtl ? item.categoryNameAr : item.categoryName,
    item.buildingName,
    item.unitNumber,
    item.tenantName,
    item.technicianName ?? '',
    getTicketStatusLabel(item.status, isRtl),
    item.repairCost !== null ? item.repairCost.toFixed(2) : '',
    item.lateFee.toFixed(2),
    item.totalDue.toFixed(2),
    getPaidLabel(item.tenantPaid, isRtl),
    item.tenantPaidAt ? item.tenantPaidAt.slice(0, 10) : '',
  ]);

  const csvContent =
    '\uFEFF' +
    [headers, ...rows]
      .map((row) => row.map(escapeCsvCell).join(','))
      .join('\r\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'repair-payments.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
