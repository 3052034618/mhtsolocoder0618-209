import { cn } from '@/lib/utils';

type Status = 'idle' | 'in_use' | 'reserved' | 'maintenance';

interface StatusBadgeProps {
  status: Status;
  className?: string;
}

const statusConfig: Record<Status, { label: string; class: string }> = {
  idle: { label: '空闲', class: 'status-idle' },
  in_use: { label: '使用中', class: 'status-inuse' },
  reserved: { label: '预约中', class: 'status-reserved' },
  maintenance: { label: '维护中', class: 'status-maintenance' },
};

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status];
  return <span className={cn(config.class, className)}>{config.label}</span>;
}
