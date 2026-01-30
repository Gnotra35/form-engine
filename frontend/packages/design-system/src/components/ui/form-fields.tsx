// @ts-nocheck
import * as React from "react"
import { Input } from "./input"
import { Label } from "./label"
import { Textarea } from "./textarea"
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "./select"
import { cn } from "../../utils/cn"

export interface InputFieldProps extends React.InputHTMLAttributes<HTMLInputElement> {
    label?: string
    error?: string
}

export const InputField = React.forwardRef<HTMLInputElement, InputFieldProps>(
    ({ className, label, error, id, ...props }, ref) => {
        const generatedId = React.useId()
        const inputId = id || generatedId

        return (
            <div className={cn("space-y-2", className)}>
                {label && <Label htmlFor={inputId}>{label}{props.required && <span className="text-destructive ml-1">*</span>}</Label>}
                <Input
                    id={inputId}
                    ref={ref}
                    className={cn(error && "border-destructive focus-visible:ring-destructive")}
                    {...props}
                />
                {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            </div>
        )
    }
)
InputField.displayName = "InputField"

export interface TextAreaFieldProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
    label?: string
    error?: string
}

export const TextAreaField = React.forwardRef<HTMLTextAreaElement, TextAreaFieldProps>(
    ({ className, label, error, id, ...props }, ref) => {
        const generatedId = React.useId()
        const inputId = id || generatedId

        return (
            <div className={cn("space-y-2", className)}>
                {label && <Label htmlFor={inputId}>{label}{props.required && <span className="text-destructive ml-1">*</span>}</Label>}
                <Textarea
                    id={inputId}
                    ref={ref}
                    className={cn(error && "border-destructive focus-visible:ring-destructive")}
                    {...props}
                />
                {error && <p className="text-sm font-medium text-destructive">{error}</p>}
            </div>
        )
    }
)
TextAreaField.displayName = "TextAreaField"

export interface SelectOption {
    value: string
    label: string
}

export interface SelectFieldProps extends Omit<React.ComponentPropsWithoutRef<typeof Select>, 'onValueChange'> {
    label?: string
    error?: string
    options: SelectOption[]
    onChange?: (e: { target: { name: string; value: string } }) => void
    placeholder?: string
    className?: string
    name: string
    value?: string
}

export const SelectField = ({
    label,
    error,
    options,
    onChange,
    placeholder,
    className,
    name,
    value,
    ...props
}: SelectFieldProps) => {
    const generatedId = React.useId()

    const handleValueChange = (newValue: string) => {
        if (onChange) {
            onChange({ target: { name, value: newValue } })
        }
    }

    return (
        <div className={cn("space-y-2", className)}>
            {label && <Label htmlFor={generatedId}>{label}</Label>}
            <Select value={value} onValueChange={handleValueChange} {...props}>
                <SelectTrigger id={generatedId} className={cn(error && "border-destructive focus:ring-destructive")}>
                    <SelectValue placeholder={placeholder} />
                </SelectTrigger>
                <SelectContent>
                    {options.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                            {option.label}
                        </SelectItem>
                    ))}
                </SelectContent>
            </Select>
            {error && <p className="text-sm font-medium text-destructive">{error}</p>}
        </div>
    )
}

