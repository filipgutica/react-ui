'use client'

import { createContext, useContext, useId } from 'react'
import type { ComponentProps, ReactNode } from 'react'
import { Slider as SliderPrimitive, Switch as SwitchPrimitive, Toggle } from 'radix-ui'

import { cx } from '../lib/cx.js'
import { CheckIcon } from '../lib/icons.js'
import type { ControlSize } from '../lib/types.js'
import { useControllable } from '../lib/use-controllable.js'
import { useFieldControl } from './field.js'

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'size' | 'type'> {
  onCheckedChange?: ((checked: boolean) => void) | undefined
  /** Draws a circle, as a task's check has. */
  round?: boolean | undefined
  size?: ControlSize | undefined
}

/** A native checkbox. `children` is its label; without them, name it with `aria-label`. */
export function Checkbox({ className, style, size = 'md', round = false, onCheckedChange, onChange, children, ...props }: CheckboxProps) {
  const control = useFieldControl(props)
  return (
    <label data-slot="checkbox" className={cx('fg-checkbox', className)} style={style} data-size={size} data-round={round ? '' : undefined}>
      <span className="fg-checkbox__box">
        <input
          {...props}
          {...control}
          type="checkbox"
          className="fg-checkbox__input"
          onChange={(event) => {
            onChange?.(event)
            onCheckedChange?.(event.currentTarget.checked)
          }}
        />
        <CheckIcon />
      </span>
      {children ? <span className="fg-checkbox__label">{children}</span> : null}
    </label>
  )
}

export interface SwitchProps extends Omit<ComponentProps<typeof SwitchPrimitive.Root>, 'asChild' | 'children'> {
  label?: ReactNode | undefined
  description?: ReactNode | undefined
  size?: ControlSize | undefined
}

export function Switch({ className, style, label, description, size = 'md', disabled, id, ...props }: SwitchProps) {
  const generatedId = useId()
  const control = useFieldControl({ ...props, id: id ?? generatedId })
  const descriptionId = `${control.id}-switch-description`
  return (
    <div data-slot="switch" className={cx('fg-switch', className)} style={style} data-size={size} data-disabled={disabled ? '' : undefined}>
      <SwitchPrimitive.Root
        {...props}
        {...control}
        aria-describedby={[control['aria-describedby'], description ? descriptionId : undefined].filter(Boolean).join(' ') || undefined}
        className="fg-switch__control"
        disabled={disabled}
      >
        <span className="fg-switch__track" aria-hidden="true" />
      </SwitchPrimitive.Root>
      {label || description
        ? (
            <span className="fg-switch__text">
              {label ? <label htmlFor={control.id}>{label}</label> : null}
              {description ? <span id={descriptionId} className="fg-switch__description">{description}</span> : null}
            </span>
          )
        : null}
    </div>
  )
}

export interface ToggleButtonProps extends Omit<ComponentProps<typeof Toggle.Root>, 'asChild'> {
  description?: ReactNode | undefined
  size?: ControlSize | undefined
}

export function ToggleButton({ className, size = 'md', description, children, ...props }: ToggleButtonProps) {
  return (
    <Toggle.Root data-slot="toggle-button" className={cx('fg-toggle-button', className)} data-size={size} {...props}>
      <span className="fg-switch__track" aria-hidden="true" />
      <span className="fg-toggle-button__text">
        <span>{children}</span>
        {description ? <span className="fg-toggle-button__description">{description}</span> : null}
      </span>
    </Toggle.Root>
  )
}

const RadioCardContext = createContext<{ name: string, value: string | null, select: (value: string) => void, disabled: boolean } | null>(null)

export interface RadioCardGroupProps extends Omit<ComponentProps<'div'>, 'defaultValue'> {
  /** The form field's name. */
  name?: string | undefined
  value?: string | null | undefined
  defaultValue?: string | null | undefined
  onValueChange?: ((value: string) => void) | undefined
  disabled?: boolean | undefined
}

/** Native radios, drawn as cards. Name the group with `aria-label` or `aria-labelledby`. */
export function RadioCardGroup({ className, name, value, defaultValue = null, onValueChange, disabled = false, ...props }: RadioCardGroupProps) {
  const generatedName = useId()
  const [selected, setSelected] = useControllable<string | null>({
    value,
    defaultValue,
    onChange: (next) => { if (next !== null) onValueChange?.(next) },
  })
  return (
    <RadioCardContext value={{ name: name ?? generatedName, value: selected, select: setSelected, disabled }}>
      <div data-slot="radio-card-group" role="radiogroup" className={cx('fg-radio-card-group', className)} {...props} />
    </RadioCardContext>
  )
}

export interface RadioCardProps extends Omit<ComponentProps<'input'>, 'type' | 'name' | 'value' | 'checked' | 'defaultChecked'> {
  value: string
}

export function RadioCard({ className, style, value, disabled = false, onChange, children, ...props }: RadioCardProps) {
  const group = useContext(RadioCardContext)
  if (!group) throw new Error('RadioCard must be inside a RadioCardGroup')
  return (
    <label data-slot="radio-card" className={cx('fg-radio-card', className)} style={style}>
      <span className="fg-radio-card__content">{children}</span>
      <span className="fg-checkbox__box">
        <input
          {...props}
          type="radio"
          className="fg-checkbox__input"
          name={group.name}
          value={value}
          checked={group.value === value}
          disabled={disabled || group.disabled}
          onChange={(event) => {
            onChange?.(event)
            group.select(value)
          }}
        />
        <CheckIcon />
      </span>
    </label>
  )
}

export interface SliderProps extends Omit<ComponentProps<typeof SliderPrimitive.Root>, 'asChild' | 'children' | 'value' | 'defaultValue' | 'onValueChange' | 'onValueCommit'> {
  label: string
  value?: number | undefined
  defaultValue?: number | undefined
  onValueChange?: ((value: number) => void) | undefined
  size?: ControlSize | undefined
}

export function Slider({ className, label, value, defaultValue, onValueChange, min = 0, size = 'md', ...props }: SliderProps) {
  const { 'aria-describedby': describedBy } = useFieldControl(props)
  return (
    <SliderPrimitive.Root
      data-slot="slider"
      {...props}
      className={cx('fg-slider', className)}
      data-size={size}
      min={min}
      value={value === undefined ? undefined : [value]}
      defaultValue={[defaultValue ?? min]}
      onValueChange={([next]) => { if (next !== undefined) onValueChange?.(next) }}
    >
      <SliderPrimitive.Track className="fg-slider__track"><SliderPrimitive.Range className="fg-slider__range" /></SliderPrimitive.Track>
      <SliderPrimitive.Thumb className="fg-slider__thumb" aria-label={label} aria-describedby={describedBy} />
    </SliderPrimitive.Root>
  )
}
