import type { VariantProps } from 'class-variance-authority'
import { cva } from 'class-variance-authority'

export { default as Alert } from './Alert.vue'
export { default as AlertDescription } from './AlertDescription.vue'
export { default as AlertTitle } from './AlertTitle.vue'

export const alertVariants = cva(
  'relative w-full rounded-lg border px-4 py-3 text-sm grid has-[>svg]:grid-cols-[calc(var(--spacing)*4)_1fr] grid-cols-[0_1fr] has-[>svg]:gap-x-3 gap-y-0.5 items-start [&>svg]:size-4 [&>svg]:translate-y-0.5 [&>svg]:text-current',
  {
    variants: {
      variant: {
        default: 'bg-card text-card-foreground',
        destructive:
          'border-destructive/30 bg-destructive-soft text-destructive [&>svg]:text-current *:data-[slot=alert-description]:text-destructive/90',
        warning:
          'border-warning/40 bg-warning-soft text-foreground [&>svg]:text-warning *:data-[slot=alert-description]:text-foreground/85',
        success:
          'border-success/30 bg-success-soft text-foreground [&>svg]:text-success *:data-[slot=alert-description]:text-foreground/85',
        info:
          'border-brand/25 bg-brand-soft text-foreground [&>svg]:text-brand *:data-[slot=alert-description]:text-foreground/85',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
)

export type AlertVariants = VariantProps<typeof alertVariants>
