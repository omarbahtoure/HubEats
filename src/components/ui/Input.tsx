import { forwardRef, useState, useRef, useEffect, type ReactNode } from 'react';
import { Check, ChevronDown } from '@/lib/lucide-custom';
import { cn } from '@/lib/cn';

// ==========================================
// 🛠️ TYPES PARTAGÉS
// ==========================================

export interface BaseFieldProps {
    label?: string;
    error?: string;
    helper?: string;
    optional?: boolean;
}

// ==========================================
// 📝 COMPOSANT INPUT
// ==========================================

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement>, BaseFieldProps {
    leftElement?: ReactNode;
    rightElement?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
    ({ className, label, error, helper, optional, leftElement, rightElement, id, disabled, ...props }, ref) => {
        const inputId = id ?? props.name;

        return (
            <div className="space-y-1.5 w-full">
                {label && (
                    <div className="flex items-center justify-between">
                        <label htmlFor={inputId} className={cn("block text-sm font-semibold tracking-tight text-grigio-700", disabled && "text-grigio-400")}>
                            {label}
                        </label>
                        {optional && <span className="text-[11px] font-medium uppercase tracking-wider text-grigio-400">Optionnel</span>}
                    </div>
                )}

                <div className="relative flex items-center">
                    {leftElement && <div className="pointer-events-none absolute left-3 flex items-center text-grigio-400">{leftElement}</div>}

                    <input
                        id={inputId}
                        ref={ref}
                        disabled={disabled}
                        className={cn(
                            'flex h-10 w-full rounded-lg border bg-bianco py-2 text-sm text-nero placeholder:text-grigio-400 transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)]',
                            leftElement ? 'pl-10' : 'pl-3',
                            rightElement ? 'pr-10' : 'pr-3',
                            'focus:outline-none focus:ring-4 focus:ring-verde/15',
                            error ? 'border-rosso focus:border-rosso focus:ring-rosso/15' : 'border-grigio-200 hover:border-grigio-300 focus:border-verde',
                            'disabled:cursor-not-allowed disabled:bg-grigio-50/60 disabled:text-grigio-500',
                            className,
                        )}
                        aria-invalid={!!error}
                        {...props}
                    />

                    {rightElement && <div className="absolute right-3 flex items-center text-grigio-400">{rightElement}</div>}
                </div>

                {error && <p className="text-xs font-medium text-rosso animate-in fade-in slide-in-from-top-1 duration-200">{error}</p>}
                {helper && !error && <p className="text-xs text-grigio-500">{helper}</p>}
            </div>
        );
    }
);
Input.displayName = 'Input';

// ==========================================
// 📋 COMPOSANT SELECT SUR-MESURE
// ==========================================

export interface SelectOption {
    value: string;
    label: string;
    icon?: ReactNode;
}

export interface SelectProps extends Omit<React.SelectHTMLAttributes<HTMLSelectElement>, 'options'>, BaseFieldProps {
    options: SelectOption[];
    leftIcon?: ReactNode;
    onValueChange?: (value: string) => void;
}

export const Select = forwardRef<HTMLSelectElement, SelectProps>(
    ({ className, label, error, helper, optional, leftIcon, id, disabled, options, value, defaultValue, onValueChange, onChange, ...props }, ref) => {
        const selectId = id ?? props.name;
        const [isOpen, setIsOpen] = useState(false);
        const [internalValue, setInternalValue] = useState(value || defaultValue || '');
        const containerRef = useRef<HTMLDivElement>(null);

        useEffect(() => {
            const handleOutsideClick = (event: MouseEvent) => {
                if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
                    setIsOpen(false);
                }
            };
            if (isOpen) document.addEventListener('mousedown', handleOutsideClick);
            return () => document.removeEventListener('mousedown', handleOutsideClick);
        }, [isOpen]);

        // Mettre à jour la valeur interne si la prop 'value' change (utile avec react-hook-form)
        useEffect(() => {
            if (value !== undefined) setInternalValue(value);
        }, [value]);

        const selectedOption = options.find(opt => opt.value === internalValue);

        const handleSelect = (val: string) => {
            setInternalValue(val);
            setIsOpen(false);
            if (onValueChange) onValueChange(val);
            if (onChange) {
                const fakeEvent = { target: { name: props.name, value: val } } as React.ChangeEvent<HTMLSelectElement>;
                onChange(fakeEvent);
            }
        };

        return (
            <div className="space-y-1.5 w-full" ref={containerRef}>
                {label && (
                    <div className="flex items-center justify-between">
                        <label htmlFor={selectId} className={cn("block text-sm font-semibold tracking-tight text-grigio-700", disabled && "text-grigio-400")}>{label}</label>
                        {optional && <span className="text-[11px] font-medium uppercase tracking-wider text-grigio-400">Optionnel</span>}
                    </div>
                )}

                <div className="relative">
                    <select ref={ref} id={selectId} value={internalValue} onChange={(e) => handleSelect(e.target.value)} className="hidden" disabled={disabled} {...props}>
                        <option value="" disabled>Sélectionnez...</option>
                        {options.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
                    </select>

                    <button
                        type="button"
                        disabled={disabled}
                        onClick={() => !disabled && setIsOpen(!isOpen)}
                        className={cn(
                            'flex h-10 w-full items-center justify-between rounded-lg border bg-bianco py-2 pr-3 text-sm transition-all duration-200 ease-out text-left',
                            leftIcon ? 'pl-10' : 'pl-3',
                            isOpen ? 'border-verde ring-4 ring-verde/15' : 'border-grigio-200 hover:border-grigio-300',
                            error && !isOpen ? 'border-rosso focus:border-rosso focus:ring-rosso/15' : '',
                            disabled ? 'cursor-not-allowed bg-grigio-50/60 text-grigio-500' : 'cursor-pointer text-nero',
                            className,
                        )}
                    >
                        {leftIcon && <div className="absolute left-3 flex items-center text-grigio-400">{leftIcon}</div>}
                        <span className={cn("truncate", !selectedOption && "text-grigio-400")}>{selectedOption ? selectedOption.label : "Sélectionnez..."}</span>
                        <ChevronDown className={cn("h-4 w-4 text-grigio-400 transition-transform duration-200", isOpen && "rotate-180")} />
                    </button>

                    {isOpen && (
                        <div className="absolute left-0 top-[calc(100%+4px)] z-50 max-h-60 w-full overflow-y-auto rounded-xl border border-grigio-100 bg-bianco p-1.5 shadow-xl shadow-grigio-200/50 outline-none animate-in fade-in zoom-in-95 duration-100 custom-scrollbar">
                            <ul className="flex flex-col gap-0.5">
                                {options.map((option) => {
                                    const isSelected = internalValue === option.value;
                                    return (
                                        <li
                                            key={option.value}
                                            onClick={() => handleSelect(option.value)}
                                            className={cn(
                                                "relative flex cursor-pointer items-center justify-between rounded-md py-2 pl-3 pr-9 text-sm font-medium transition-colors",
                                                isSelected ? "bg-verde/10 text-verde-dark" : "text-nero hover:bg-grigio-50"
                                            )}
                                        >
                                            <div className="flex items-center gap-2">
                                                {option.icon && <span className="text-grigio-400">{option.icon}</span>}
                                                <span className="truncate">{option.label}</span>
                                            </div>
                                            {isSelected && <span className="absolute right-3 flex items-center text-verde"><Check className="h-4 w-4" /></span>}
                                        </li>
                                    );
                                })}
                            </ul>
                        </div>
                    )}
                </div>
                {error && <p className="text-xs font-medium text-rosso animate-in fade-in slide-in-from-top-1">{error}</p>}
                {helper && !error && <p className="text-xs text-grigio-500">{helper}</p>}
            </div>
        );
    }
);
Select.displayName = 'Select';

// ==========================================
// 📝 COMPOSANT TEXTAREA
// ==========================================

export interface TextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement>, BaseFieldProps {}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(
    ({ className, label, error, helper, optional, id, disabled, ...props }, ref) => {
        const textareaId = id ?? props.name;

        return (
            <div className="space-y-1.5 w-full">
                {label && (
                    <div className="flex items-center justify-between">
                        <label htmlFor={textareaId} className={cn("block text-sm font-semibold tracking-tight text-grigio-700", disabled && "text-grigio-400")}>{label}</label>
                        {optional && <span className="text-[11px] font-medium uppercase tracking-wider text-grigio-400">Optionnel</span>}
                    </div>
                )}
                <textarea
                    id={textareaId}
                    ref={ref}
                    disabled={disabled}
                    className={cn(
                        'flex min-h-[80px] w-full rounded-lg border bg-bianco px-3 py-2 text-sm text-nero placeholder:text-grigio-400 transition-all duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] resize-y',
                        'focus:outline-none focus:ring-4 focus:ring-verde/15',
                        error ? 'border-rosso focus:border-rosso focus:ring-rosso/15' : 'border-grigio-200 hover:border-grigio-300 focus:border-verde',
                        'disabled:cursor-not-allowed disabled:bg-grigio-50/60 disabled:text-grigio-500',
                        className,
                    )}
                    aria-invalid={!!error}
                    {...props}
                />
                {error && <p className="text-xs font-medium text-rosso animate-in fade-in slide-in-from-top-1">{error}</p>}
                {helper && !error && <p className="text-xs text-grigio-500">{helper}</p>}
            </div>
        );
    }
);
Textarea.displayName = 'Textarea';
