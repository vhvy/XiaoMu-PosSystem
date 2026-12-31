import type * as React from "react";
import { cn } from "cn";

function Label({
  className,
  required,
  children,
  ...props
}: React.ComponentProps<"label"> & { required?: boolean }) {
  return (
    <label
      data-slot="label"
      className={cn(
        "flex items-center text-sm leading-none font-medium select-none group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:opacity-50 peer-disabled:cursor-not-allowed peer-disabled:opacity-50",
        required ? "gap-1" : "gap-2",
        className
      )}
      {...props}
    >
      {children}
      {required && (
        <span aria-hidden="true" className="font-semibold text-destructive">
          *
        </span>
      )}
    </label>
  );
}

export { Label };
