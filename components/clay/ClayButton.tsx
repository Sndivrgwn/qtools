"use client";

import React from "react";
import { Loader2 } from "lucide-react";

export type ClayButtonVariant =
  | "primary"
  | "coral"
  | "teal"
  | "amber"
  | "neutral";

export type ClayButtonSize = "sm" | "md" | "lg";

export interface ClayButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ClayButtonVariant;
  size?: ClayButtonSize;
  loading?: boolean;
  icon?: React.ReactNode;
  fullWidth?: boolean;
}

const variantClasses: Record<ClayButtonVariant, string> = {
  primary: "clay-button-primary",
  coral: "clay-button-coral",
  teal: "clay-button-teal",
  amber: "clay-button-amber",
  neutral: "clay-button-neutral",
};

const sizeClasses: Record<ClayButtonSize, string> = {
  sm: "px-4 py-2 text-sm gap-1.5",
  md: "px-5 py-3 text-sm sm:text-base gap-2",
  lg: "px-7 py-3.5 text-base sm:text-lg gap-2.5",
};

export function ClayButton({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  icon,
  fullWidth = false,
  disabled,
  className = "",
  type = "button",
  ...props
}: ClayButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`clay-button inline-flex items-center justify-center font-bold select-none ${
        variantClasses[variant]
      } ${sizeClasses[size]} ${fullWidth ? "w-full" : ""} ${className}`}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2.5} />
      ) : icon ? (
        <span className="shrink-0 flex items-center">{icon}</span>
      ) : null}
      {children}
    </button>
  );
}
