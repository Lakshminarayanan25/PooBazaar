import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { format, parseISO } from 'date-fns'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/**
 * Format a number as Indian Rupees
 * e.g. 1234.5 → "₹1,234.50"
 */
export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount)
}

/**
 * Format kg decimal as human-readable weight
 * 1.250 → "1 kg 250 g"
 * 0.500 → "500 g"
 * 2.000 → "2 kg"
 */
export function formatWeight(kg: number): string {
  const kgPart = Math.floor(kg)
  const gPart = Math.round((kg - kgPart) * 1000)
  if (kgPart === 0) return `${gPart} g`
  if (gPart === 0) return `${kgPart} kg`
  return `${kgPart} kg ${gPart} g`
}

/**
 * Format a date string or Date object as "15 Jun 2024"
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? parseISO(date) : date
  return format(d, 'd MMM yyyy')
}

/**
 * Combine kg and g into a single kg decimal
 * e.g. combineWeight(1, 250) → 1.250
 */
export function combineWeight(kg: number, g: number): number {
  return kg + g / 1000
}

/**
 * Split a kg decimal into kg and g components
 * e.g. splitWeight(1.250) → { kg: 1, g: 250 }
 */
export function splitWeight(kgDecimal: number): { kg: number; g: number } {
  const kg = Math.floor(kgDecimal)
  const g = Math.round((kgDecimal - kg) * 1000)
  return { kg, g }
}

/**
 * Safe currency multiplication using integer paise arithmetic
 * quantity (kg) * price (per kg) → amount in rupees
 */
export function calcAmount(quantityKg: number, pricePerKg: number): number {
  const paise = Math.round(quantityKg * 1000) * Math.round(pricePerKg * 100)
  return paise / 100000
}

/**
 * Get today's date as YYYY-MM-DD string
 */
export function todayISO(): string {
  return new Date().toISOString().split('T')[0]!
}
