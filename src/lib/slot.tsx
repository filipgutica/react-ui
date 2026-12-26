import type { ComponentPropsWithRef, ElementType, ReactElement, ReactNode } from 'react'
import { useRender } from '@base-ui/react/use-render'

/** Draws its single child with these props merged in. The child's own props win, and its handler runs first. */
export function Slot({ children, ref, ...props }: ComponentPropsWithRef<ElementType>) {
  return useRender({ enabled: Boolean(children), render: children as ReactElement, ref, props })
}

/** What `asChild` is to a Base UI part: the child to draw, in place of content to put inside. */
export const renderChild = (asChild: boolean, children: ReactNode) => asChild ? { render: children as ReactElement } : { children }
