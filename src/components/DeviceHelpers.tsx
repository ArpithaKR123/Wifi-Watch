import {
  Laptop,
  Smartphone,
  Tv,
  Router,
  HelpCircle,
} from 'lucide-react';
import { DeviceStatus, DeviceType } from '../types/network';

export function DeviceTypeIcon({
  type,
  className = 'w-4 h-4',
}: {
  type: DeviceType;
  className?: string;
}) {
  switch (type) {
    case 'Router':
      return <Router className={className} aria-hidden="true" />;
    case 'Laptop':
      return <Laptop className={className} aria-hidden="true" />;
    case 'Phone':
      return <Smartphone className={className} aria-hidden="true" />;
    case 'Smart TV':
      return <Tv className={className} aria-hidden="true" />;
    default:
      return <HelpCircle className={className} aria-hidden="true" />;
  }
}

const STATUS_BADGE_MAP: Record<
  DeviceStatus,
  { bg: string; text: string; dot: string }
> = {
  Online: {
    bg: 'bg-[#103229]',
    text: 'text-[#35D07F]',
    dot: 'bg-[#35D07F]',
  },
  New: {
    bg: 'bg-[#332818]',
    text: 'text-[#F7B84B]',
    dot: 'bg-[#F7B84B]',
  },
  Offline: {
    bg: 'bg-[#351A28]',
    text: 'text-[#FF5C70]',
    dot: 'bg-[#FF5C70]',
  },
};

export function DeviceStatusPill({ status }: { status: DeviceStatus }) {
  const style = STATUS_BADGE_MAP[status] || STATUS_BADGE_MAP.Offline;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${style.bg} ${style.text}`}
    >
      <span className={`w-1.5 h-1.5 rounded-full ${style.dot}`} aria-hidden="true" />
      <span>{status}</span>
    </span>
  );
}
