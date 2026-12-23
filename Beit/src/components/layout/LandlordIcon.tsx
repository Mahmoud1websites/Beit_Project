import {
  BarChart3,
  Building2,
  DoorOpen,
  FileText,
  Inbox,
  LayoutDashboard,
  type LucideIcon,
  Receipt,
  Settings,
  Ticket,
  Wallet,
  Wrench,
} from 'lucide-react';
import type { LandlordIconName } from '../../types/landlord';

const ICON_MAP: Record<LandlordIconName, LucideIcon> = {
  dashboard: LayoutDashboard,
  buildings: Building2,
  units: DoorOpen,
  'rental-requests': Inbox,
  leases: FileText,
  rent: Wallet,
  tickets: Ticket,
  technicians: Wrench,
  'maintenance-pay': Receipt,
  'financial-report': BarChart3,
  settings: Settings,
};

interface LandlordIconProps {
  name: LandlordIconName;
  className?: string;
}

export function LandlordIcon({ name, className }: LandlordIconProps) {
  const Icon = ICON_MAP[name];
  return <Icon className={className} size={20} strokeWidth={1.75} aria-hidden="true" />;
}
