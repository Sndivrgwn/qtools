"use client";

import React from "react";
import { motion, type HTMLMotionProps } from "framer-motion";

export interface ClayCardProps extends Omit<HTMLMotionProps<"div">, "children"> {
  children: React.ReactNode;
  variant?: "default" | "sm" | "inset";
  hoverable?: boolean;
  className?: string;
}

export function ClayCard({
  children,
  variant = "default",
  hoverable = false,
  className = "",
  ...props
}: ClayCardProps) {
  const baseClass =
    variant === "inset"
      ? "clay-inset"
      : variant === "sm"
      ? "clay-card-sm"
      : "clay-card";

  return (
    <motion.div
      whileHover={hoverable ? { y: -6, scale: 1.015 } : undefined}
      whileTap={hoverable ? { scale: 0.985 } : undefined}
      transition={{ type: "spring", stiffness: 360, damping: 24 }}
      className={`${baseClass} ${className}`}
      {...props}
    >
      {children}
    </motion.div>
  );
}
