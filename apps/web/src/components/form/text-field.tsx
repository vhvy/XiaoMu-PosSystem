import type { ReactNode } from "react";
import { useFieldContext } from "./form-context";
import { Label } from "#comp/ui/label.tsx";
import { InputGroup, InputGroupAddon, InputGroupInput } from "#comp/ui/input-group.tsx";

interface TextFieldProps {
  label: string;
  required?: boolean;
  placeholder?: string;
  type?: "text" | "password";
  icon?: ReactNode;
  endAddon?: ReactNode;
  autoComplete?: string;
}

export function TextField({
  label,
  required,
  placeholder,
  type,
  icon,
  endAddon,
  autoComplete
}: TextFieldProps) {
  const field = useFieldContext<string>();

  const { isTouched, isValid, errors } = field.state.meta;
  const isInvalid = isTouched && !isValid;
  const errorId = `${field.name}-error`;

  return (
    <div className="grid gap-2">
      <Label htmlFor={field.name} required={required}>{label}</Label>
      <InputGroup>
        {icon && <InputGroupAddon>{icon}</InputGroupAddon>}
        <InputGroupInput
          id={field.name}
          name={field.name}
          type={type}
          autoComplete={autoComplete}
          value={field.state.value}
          onChange={e => field.handleChange(e.target.value)}
          onBlur={field.handleBlur}
          aria-required={required}
          aria-invalid={isInvalid}
          aria-describedby={isInvalid ? errorId : undefined}
          placeholder={placeholder}
        />
        {endAddon && <InputGroupAddon align="inline-end">{endAddon}</InputGroupAddon>}
      </InputGroup>

      {
        isInvalid && (
          <p id={errorId} role="alert" className="-mt-1 text-[13px] leading-5 text-destructive">
            {errors[0]?.message}
          </p>
        )
      }
    </div>
  );
}
