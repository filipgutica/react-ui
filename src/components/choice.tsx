'use client'

import { createContext, useContext, useId } from 'react'
import type { ComponentProps, MouseEvent, MouseEventHandler, ReactNode } from 'react'
import { DirectionProvider } from '@base-ui/react/direction-provider'
import { Slider as BaseSlider } from '@base-ui/react/slider'
import { Switch as BaseSwitch } from '@base-ui/react/switch'
import { Toggle } from '@base-ui/react/toggle'
import type { BaseUIEvent } from '@base-ui/react/types'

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

/** The caller's own click handler, which keeps the control as it is when it calls `preventDefault`. */
const withVeto = (onClick: MouseEventHandler<HTMLButtonElement> | undefined) => (event: MouseEvent<HTMLButtonElement>) => {
  onClick?.(event)
  if (event.defaultPrevented) (event as BaseUIEvent<typeof event>).preventBaseUIHandler()
}

export interface SwitchProps extends Omit<ComponentProps<'button'>, 'children' | 'value'> {
  checked?: boolean | undefined
  defaultChecked?: boolean | undefined
  onCheckedChange?: ((checked: boolean) => void) | undefined
  /** What a form sends while the switch is on. Left out, it is "on". */
  value?: string | undefined
  required?: boolean | undefined
  label?: ReactNode | undefined
  description?: ReactNode | undefined
  size?: ControlSize | undefined
}

export function Switch({ className, style, label, description, size = 'md', checked, defaultChecked, onCheckedChange, name, value, form, required, disabled, id, onClick, ...props }: SwitchProps) {
  const generatedId = useId()
  const [on, setOn] = useControllable({ value: checked, defaultValue: defaultChecked ?? false, onChange: onCheckedChange })
  const control = useFieldControl({ ...props, id: id ?? generatedId })
  const descriptionId = `${control.id}-switch-description`
  return (
    <div data-slot="switch" className={cx('fg-switch', className)} style={style} data-size={size} data-disabled={disabled ? '' : undefined}>
      <BaseSwitch.Root
        nativeButton
        // Base UI draws a span, so what only a button takes goes on the button.
        render={(
          <button
            {...props}
            {...control}
            aria-describedby={[control['aria-describedby'], description ? descriptionId : undefined].filter(Boolean).join(' ') || undefined}
            onClick={withVeto(onClick)}
          />
        )}
        checked={on}
        onCheckedChange={next => setOn(next)}
        name={name}
        value={value}
        form={form}
        required={required}
        data-state={on ? 'checked' : 'unchecked'}
        className="fg-switch__control"
        disabled={disabled}
      >
        <span className="fg-switch__track" aria-hidden="true" />
      </BaseSwitch.Root>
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

export interface ToggleButtonProps extends Omit<ComponentProps<'button'>, 'value'> {
  pressed?: boolean | undefined
  defaultPressed?: boolean | undefined
  onPressedChange?: ((pressed: boolean) => void) | undefined
  description?: ReactNode | undefined
  size?: ControlSize | undefined
}

export function ToggleButton({ className, size = 'md', pressed, defaultPressed = false, onPressedChange, onClick, description, children, ...props }: ToggleButtonProps) {
  const [on, setOn] = useControllable({ value: pressed, defaultValue: defaultPressed, onChange: onPressedChange })
  return (
    <Toggle
      data-slot="toggle-button"
      className={cx('fg-toggle-button', className)}
      data-size={size}
      data-state={on ? 'on' : 'off'}
      {...props}
      pressed={on}
      onPressedChange={next => setOn(next)}
      onClick={withVeto(onClick)}
    >
      <span className="fg-switch__track" aria-hidden="true" />
      <span className="fg-toggle-button__text">
        <span>{children}</span>
        {description ? <span className="fg-toggle-button__description">{description}</span> : null}
      </span>
    </Toggle>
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

export interface SliderProps extends Omit<ComponentProps<'span'>, 'children' | 'defaultValue'> {
  label: string
  value?: number | undefined
  defaultValue?: number | undefined
  onValueChange?: ((value: number) => void) | undefined
  min?: number | undefined
  max?: number | undefined
  /** Page Up, Page Down, and Shift with an arrow key move ten steps. */
  step?: number | undefined
  size?: ControlSize | undefined
  disabled?: boolean | undefined
  /** The form field's name. */
  name?: string | undefined
  /** The id of the form that it belongs to, when it is outside that form. */
  form?: string | undefined
  /** Puts the lowest value at the other end. */
  inverted?: boolean | undefined
}

export function Slider({ ref, className, label, value, defaultValue, onValueChange, min = 0, step = 1, size = 'md', dir = 'ltr', inverted = false, ...props }: SliderProps) {
  const { 'aria-describedby': describedBy } = useFieldControl(props)
  const direction = (dir === 'rtl') === inverted ? 'ltr' : 'rtl'
  return (
    <DirectionProvider direction={direction}>
      <BaseSlider.Root
        render={<span ref={ref} />}
        data-slot="slider"
        role={undefined}
        dir={dir}
        {...props}
        className={cx('fg-slider', className)}
        data-size={size}
        min={min}
        step={step}
        largeStep={step * 10}
        value={value}
        defaultValue={defaultValue ?? min}
        onValueChange={next => onValueChange?.(next)}
      >
        <BaseSlider.Control render={<span />} className="fg-slider__control" dir={direction}>
          {/* The rail is as long as the thumb's centre travels, so the thumb needs no measuring and stands in place before scripts run. */}
          <span className="fg-slider__rail">
            <BaseSlider.Track render={<span />} className="fg-slider__track"><BaseSlider.Indicator render={<span />} className="fg-slider__range" /></BaseSlider.Track>
            <BaseSlider.Thumb render={<span />} className="fg-slider__thumb" aria-label={label} aria-describedby={describedBy} />
          </span>
        </BaseSlider.Control>
      </BaseSlider.Root>
    </DirectionProvider>
  )
}
