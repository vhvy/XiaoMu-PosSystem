import type * as React from "react";
import { Input as InputPrimitive } from "@base-ui/react/input";
import { cn } from "cn";

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      type={type}
      data-slot="input"
      className={cn(
        "h-control py-1 file:mr-2 file:border-0 file:bg-secondary file:px-2 file:text-secondary-foreground w-full min-w-0 rounded-lg border border-input bg-card px-2.5 text-sm text-card-foreground outline-none placeholder:text-muted-foreground enabled:hover:border-ring focus-visible:border-ring focus-visible:ring-1 focus-visible:ring-ring disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 aria-invalid:border-destructive aria-invalid:ring-1 aria-invalid:ring-destructive",
        className
      )}
      {...props}
    />
  );
}

export { Input };
