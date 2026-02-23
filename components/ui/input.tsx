'use client';

import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "@/lib/utils"

const inputVariants = cva(
  "flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
  {
    variants: {
      variant: {
        default: "border-gray-700 focus-visible:border-neon-blue",
        mixer: "bg-gray-900 border-gray-800 focus-visible:border-neon-red rounded-lg",
        eq: "bg-gray-800 border-gray-700 focus-visible:border-neon-blue rounded-full",
        waveform: "bg-transparent border-neon-blue/30 focus-visible:border-neon-blue"
      },
      size: {
        default: "h-10 px-3 py-2",
        sm: "h-8 px-2 text-xs",
        lg: "h-12 px-4 text-base",
        xl: "h-14 px-6 text-lg"
      }
    },
    defaultVariants: {
      variant: "default",
      size: "default"
    }
  }
)

export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "size">,
  VariantProps<typeof inputVariants> {
  label?: string
  error?: string
  helperText?: string
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  isLoading?: boolean
}

const Input = React.forwardRef < HTMLInputElement, InputProps> (
  ({ className, variant, size, label, error, helperText, leftIcon, rightIcon, isLoading, type, ...props }, ref) => {
    const [isFocused, setIsFocused] = React.useState(false)
    const [isDragging, setIsDragging] = React.useState(false)

    const handleDragEnter = (e: React.DragEvent<HTMLInputElement>) => {
      e.preventDefault()
      e.stopPropagation()
      if (type === "file") {
        setIsDragging(true)
      }
    }

    const handleDragLeave = (e: React.DragEvent<HTMLInputElement>) => {
      e.preventDefault()
      e.stopPropagation()
      if (type === "file") {
        setIsDragging(false)
      }
    }

    const handleDrop = (e: React.DragEvent<HTMLInputElement>) => {
      e.preventDefault()
      e.stopPropagation()
      setIsDragging(false)

      if (type === "file" && props.onChange && e.dataTransfer.files.length > 0) {
        const event = {
          target: { files: e.dataTransfer.files }
        } as React.ChangeEvent<HTMLInputElement>
        props.onChange(event)
      }
    }

    return (
      <div className="w-full space-y-2">
        {label && (
          <label
            htmlFor={props.id}
            className="text-sm font-medium text-gray-300 leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
              {leftIcon}
            </div>
          )}

          <input
            type={type}
            className={cn(
              inputVariants({ variant, size, className }),
              leftIcon && "pl-10",
              rightIcon && "pr-10",
              isLoading && "pr-10",
              isDragging && "border-neon-blue border-2 bg-neon-blue/5",
              error && "border-red-500 focus-visible:ring-red-500"
            )}
            ref={ref}
            onFocus={(e) => {
              setIsFocused(true)
              props.onFocus?.(e)
            }}
            onBlur={(e) => {
              setIsFocused(false)
              props.onBlur?.(e)
            }}
            onDragEnter={handleDragEnter}
            onDragOver={(e) => e.preventDefault()}
            onDragLeave={handleDragLeave}
            onDrop={handleDrop}
            aria-invalid={error ? "true" : "false"}
            aria-describedby={
              error ? `${props.id}-error` : helperText ? `${props.id}-helper` : undefined
            }
            {...props}
          />

          {rightIcon && !isLoading && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400">
              {rightIcon}
            </div>
          )}

          {isLoading && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-neon-blue" />
            </div>
          )}

          {isFocused && variant === "mixer" && (
            <div className="absolute inset-0 rounded-lg ring-1 ring-neon-red/20 pointer-events-none" />
          )}
        </div>

        {error && (
          <p
            id={`${props.id}-error`}
            className="text-sm text-red-500 font-medium"
            role="alert"
          >
            {error}
          </p>
        )}

        {helperText && !error && (
          <p
            id={`${props.id}-helper`}
            className="text-sm text-gray-400"
          >
            {helperText}
          </p>
        )}

        {type === "range" && props.value !== undefined && (
          <div className="flex justify-between text-xs text-gray-400 px-1">
            <span>{props.min || 0}</span>
            <span className="text-neon-blue font-medium">{props.value}</span>
            <span>{props.max || 100}</span>
          </div>
        )}
      </div>
    )
  }
)

Input.displayName = "Input"

export { Input, inputVariants }