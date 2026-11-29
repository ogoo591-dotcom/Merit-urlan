import { Button as ButtonPrimitive } from "@base-ui/react/button";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

// shadcn (base-nova) Button — хэмжээ, өнгийг сайтын одоогийн товчтой (features/admin/components/ui.tsx primaryButton) тааруулсан.
const buttonVariants = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-transparent text-[12px] font-semibold whitespace-nowrap transition outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary-hover",
        outline: "border-border bg-card text-card-foreground hover:border-primary hover:text-primary",
        destructive: "border-destructive/30 bg-card text-destructive hover:bg-destructive/5",
        ghost: "text-card-foreground hover:bg-muted",
        link: "text-primary hover:underline underline-offset-4",
      },
      size: {
        default: "h-10 px-5",
        sm: "h-8 gap-1.5 rounded-lg px-3 text-[11px] [&_svg:not([class*='size-'])]:size-3.5",
        lg: "h-11 px-6",
        icon: "size-10",
        "icon-sm": "size-8 rounded-lg [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

function Button({ className, variant, size, ...props }: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return <ButtonPrimitive data-slot="button" className={cn(buttonVariants({ variant, size, className }))} {...props} />;
}

export { Button, buttonVariants };
