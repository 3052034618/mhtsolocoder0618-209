import { cn } from '@/lib/utils';

interface AmountDisplayProps {
  amount: number | string;
  prefix?: string;
  className?: string;
}

export default function AmountDisplay({
  amount,
  prefix = '¥',
  className,
}: AmountDisplayProps) {
  const num = typeof amount === 'string' ? parseFloat(amount) : amount;
  const value = isNaN(num) ? 0 : num;
  const formatted = value.toFixed(2);
  const [intPart, decPart] = formatted.split('.');

  return (
    <span
      className={cn(
        'font-mono font-bold text-primary-800 inline-flex items-baseline',
        className
      )}
    >
      {prefix && (
        <span className="text-gold-500 text-base mr-0.5">{prefix}</span>
      )}
      <span className="text-2xl text-gold-500">{intPart}</span>
      <span className="text-sm text-gold-400">.{decPart}</span>
    </span>
  );
}
