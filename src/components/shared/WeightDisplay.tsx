import { formatWeight } from '@/lib/utils'

interface Props {
  kg: number
  className?: string
}

export function WeightDisplay({ kg, className }: Props) {
  return <span className={className}>{formatWeight(kg)}</span>
}
