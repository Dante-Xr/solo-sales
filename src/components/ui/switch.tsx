/**
 * 修改时间：2026-12-15 14:55:00 +08:00
 * 修改内容：重构 Switch 尺寸比例与 flex 居中布局，修复滑块偏位、禁用态手型及暗黑模式轨道对比度问题。
 * 修改模型：Gemini
 */

"use client"

import * as React from "react"
import { cn } from "@/lib/utils"

export interface SwitchProps extends React.InputHTMLAttributes<HTMLInputElement> {
  onCheckedChange?: (checked: boolean) => void
}

/**
 * 通用开关组件
 * @description 保持原生 checkbox 语义与受控/非受控兼容，提供等距内边距与明暗主题高对比度滑块
 */
const Switch = React.forwardRef<HTMLInputElement, SwitchProps>(
  ({ className, onCheckedChange, onChange, disabled, checked: controlledChecked, defaultChecked, ...props }, ref) => {
    const [uncontrolledChecked, setUncontrolledChecked] = React.useState(defaultChecked ?? false)
    const isChecked = controlledChecked !== undefined ? controlledChecked : uncontrolledChecked

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (controlledChecked === undefined) {
        setUncontrolledChecked(e.target.checked)
      }
      onChange?.(e)
      onCheckedChange?.(e.target.checked)
    }

    return (
      <label
        className={cn(
          "group relative inline-flex h-6 w-11 shrink-0 select-none items-center rounded-full",
          disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer"
        )}
      >
        <input
          type="checkbox"
          ref={ref}
          className="peer sr-only"
          checked={isChecked}
          disabled={disabled}
          onChange={handleChange}
          {...props}
        />
        <span
          aria-hidden="true"
          className={cn(
            "flex h-full w-full items-center rounded-full p-0.5 ring-1 ring-inset transition-colors duration-200 ease-out",
            isChecked
              ? "bg-primary ring-primary/20"
              : "bg-muted-foreground/25 ring-border/70 dark:bg-input/70",
            "peer-focus-visible:ring-2 peer-focus-visible:ring-ring peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-background",
            !disabled && "group-hover:brightness-95 dark:group-hover:brightness-110",
            className
          )}
        >
          <span
            className={cn(
              "pointer-events-none block size-5 rounded-full shadow-sm ring-1 ring-black/5 transition-transform duration-200 ease-out",
              isChecked
                ? "translate-x-5 bg-primary-foreground"
                : "translate-x-0 bg-white dark:bg-foreground",
              !disabled && "group-active:scale-95"
            )}
          />
        </span>
      </label>
    )
  }
)

Switch.displayName = "Switch"

export { Switch }
