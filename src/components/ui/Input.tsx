import { cn } from '@/lib/cn';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helper?: string;
}

export function Input({ className, label, error, helper, id, ...props }: InputProps) {
  const inputId = id ?? props.name;
  return (
    <div className="space-y-1.5">
      {label && (
        <label htmlFor={inputId} className="text-sm font-medium text-grigio-700">
          {label}
        </label>
      )}
      <input
        id={inputId}
        className={cn(
          'flex h-10 w-full rounded-lg border bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400',
          'focus-visible:ring-2 focus-visible:ring-verde focus-visible:ring-offset-0',
          error ? 'border-rosso focus-visible:ring-rosso' : 'border-grigio-200',
          className,
        )}
        aria-invalid={!!error}
        aria-describedby={error ? `${inputId}-error` : undefined}
        {...props}
      />
      {error && (
        <p id={`${inputId}-error`} className="text-xs text-rosso" role="alert">
          {error}
        </p>
      )}
      {helper && !error && <p className="text-xs text-grigio-500">{helper}</p>}
    </div>
  );
}
