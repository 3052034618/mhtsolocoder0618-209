import { differenceInMinutes, differenceInSeconds } from 'date-fns';

export function calculateDurationMinutes(startTime: Date, endTime?: Date): number {
  const end = endTime ?? new Date();
  const seconds = differenceInSeconds(end, startTime);
  return Math.ceil(seconds / 60);
}

export function formatDuration(minutes: number): string {
  if (minutes < 60) {
    return `${minutes}分`;
  }
  const hours = Math.floor(minutes / 60);
  const remainMins = minutes % 60;
  if (remainMins === 0) {
    return `${hours}小时`;
  }
  return `${hours}小时${remainMins}分钟`;
}

export function calculateHourlyFee(
  startTime: Date,
  hourlyRate: number,
  now?: Date
): { minutes: number; fee: number } {
  const minutes = calculateDurationMinutes(startTime, now);
  let fee = 0;
  if (minutes > 30) {
    const billableMinutes = minutes - 30;
    const units = Math.ceil(billableMinutes / 15);
    fee = units * (hourlyRate / 4);
  }
  return { minutes, fee: Math.round(fee * 100) / 100 };
}

export function calculateFixedFee(
  startTime: Date,
  fixedAmount: number,
  hourlyRate: number,
  fixedHours: number = 3,
  now?: Date
): { minutes: number; fee: number } {
  const minutes = calculateDurationMinutes(startTime, now);
  const fixedMinutes = fixedHours * 60;
  let fee = fixedAmount;
  if (minutes > fixedMinutes) {
    const extraMinutes = minutes - fixedMinutes;
    const extraHours = Math.ceil(extraMinutes / 60);
    fee += extraHours * hourlyRate * 1.5;
  }
  return { minutes, fee: Math.round(fee * 100) / 100 };
}

export function calculateRentalFee(
  startTime: Date,
  hourlyFee: number,
  now?: Date
): { hours: number; fee: number } {
  const minutes = calculateDurationMinutes(startTime, now);
  const hours = Math.ceil(minutes / 60);
  const fee = hours * hourlyFee;
  return { hours, fee: Math.round(fee * 100) / 100 };
}

export function applyMemberDiscount(
  amount: number,
  level: string
): { discountAmount: number; finalAmount: number; discountRate: number } {
  const rates: Record<string, number> = {
    normal: 1,
    silver: 0.95,
    gold: 0.9,
    diamond: 0.85,
  };
  const rate = rates[level] ?? 1;
  const discountRate = rate === 1 ? 0 : (1 - rate) * 10;
  const finalAmount = Math.round(amount * rate * 100) / 100;
  const discountAmount = Math.round((amount - finalAmount) * 100) / 100;
  return { discountAmount, finalAmount, discountRate };
}

export function calculatePoints(amount: number, level: string): number {
  const multipliers: Record<string, number> = {
    normal: 1,
    silver: 1.5,
    gold: 2,
    diamond: 3,
  };
  const multiplier = multipliers[level] ?? 1;
  return Math.floor(amount * multiplier);
}

export function getRechargeBonus(amount: number): number {
  const tiers = [
    { threshold: 5000, bonus: 1000 },
    { threshold: 2000, bonus: 300 },
    { threshold: 1000, bonus: 100 },
    { threshold: 500, bonus: 30 },
  ];
  for (const tier of tiers) {
    if (amount >= tier.threshold) {
      return tier.bonus;
    }
  }
  return 0;
}

export function formatCurrency(amount: number): string {
  return `¥${amount.toFixed(2)}`;
}
