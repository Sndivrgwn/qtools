"use client";

import React from "react";

export interface ClaySliderProps {
  label?: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  valueSuffix?: string;
  accentColor?: string;
  onChange: (value: number) => void;
  disabled?: boolean;
  className?: string;
}

export function ClaySlider({
  label,
  value,
  min,
  max,
  step = 1,
  valueSuffix = "%",
  accentColor = "#6366F1",
  onChange,
  disabled = false,
  className = "",
}: ClaySliderProps) {
  const percentage = Math.max(0, Math.min(100, ((value - min) / (max - min)) * 100));

  return (
    <div className={`w-full ${className}`}>
      {(label || valueSuffix !== undefined) && (
        <div className="flex items-center justify-between mb-2.5">
          {label && (
            <span className="text-sm font-bold text-slate-700">{label}</span>
          )}
          <span
            className="clay-pill px-3 py-1 text-xs font-extrabold"
            style={{ color: accentColor }}
          >
            {value}
            {valueSuffix}
          </span>
        </div>
      )}
      <div className="relative flex items-center">
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          disabled={disabled}
          onChange={(e) => onChange(Number(e.target.value))}
          className="clay-slider w-full disabled:opacity-50 disabled:cursor-not-allowed"
          style={
            {
              "--slider-accent": accentColor,
              background: `linear-gradient(to right, ${accentColor} 0%, ${accentColor} ${percentage}%, #e2e8f8 ${percentage}%, #e2e8f8 100%)`,
            } as React.CSSProperties
          }
        />
      </div>
    </div>
  );
}
