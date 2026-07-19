import { formatINR } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface Props {
  amount: number
  className?: string
  size?: 'sm' | 'md' | 'lg'
}

export function AmountDisplay({ amount, className, size = 'md' }: Props) {
  return (
    <span className={cn(
      'font-semibold tabular-nums',
      size === 'sm' && 'text-sm',
      size === 'md' && 'text-base',
      size === 'lg' && 'text-2xl',
      className
    )}>
      {formatINR(amount)}
    </span>
  )
}
