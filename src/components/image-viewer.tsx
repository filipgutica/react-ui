'use client'

import { useEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'

import { Dialog, DialogBody, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './dialog.js'
import type { DialogProps } from './dialog.js'

/** Below this scale the text in a fitted screenshot is too small to read, so it pans at full size. */
const MIN_FIT_SCALE = 0.7

export interface ImageViewerProps extends Pick<DialogProps, 'open' | 'defaultOpen' | 'onOpenChange'> {
  /** The short name of what the image shows, such as "Ticket screenshot". */
  title: string
  src: string
  alt: string
  /** The full size in CSS pixels, such as half the pixel size of a 2x screenshot. */
  width: number
  height: number
  /** One button or link that opens the viewer. */
  trigger?: ReactNode
}

function FittedImage({ src, alt, width, height }: Pick<ImageViewerProps, 'src' | 'alt' | 'width' | 'height'>) {
  const frame = useRef<HTMLDivElement>(null)
  const [fitted, setFitted] = useState(true)
  useEffect(() => {
    const body = frame.current?.parentElement
    if (!body) return
    const measure = () => {
      const { paddingLeft, paddingRight } = getComputedStyle(body)
      setFitted((body.clientWidth - parseFloat(paddingLeft) - parseFloat(paddingRight)) / width >= MIN_FIT_SCALE)
    }
    const observer = new ResizeObserver(measure)
    observer.observe(body)
    return () => observer.disconnect()
  }, [width])
  return (
    <div ref={frame} style={{ width, maxWidth: fitted ? '100%' : 'none' }}>
      <img className="fg-image-viewer__image" src={src} alt={alt} width={width} height={height} />
    </div>
  )
}

export function ImageViewer({ title, trigger, open, defaultOpen, onOpenChange, ...image }: ImageViewerProps) {
  return (
    <Dialog open={open} defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      {trigger ? <DialogTrigger asChild>{trigger}</DialogTrigger> : null}
      <DialogContent data-variant="viewer" aria-describedby={undefined}>
        <DialogHeader><DialogTitle>{title}</DialogTitle></DialogHeader>
        {/* The scroll region takes focus so the arrow keys pan it. */}
        <DialogBody role="region" tabIndex={0} aria-label={title}><FittedImage {...image} /></DialogBody>
      </DialogContent>
    </Dialog>
  )
}
