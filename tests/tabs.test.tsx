// @vitest-environment happy-dom
import { cleanup, render, screen } from '@testing-library/react'
import { userEvent } from '@testing-library/user-event'
import { createRef } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'

import { Tabs, TabsContent, TabsList, TabsTrigger } from '@filipgutica/react-ui'

afterEach(cleanup)

describe('Tabs', () => {
  it('reports one click once, when the app does not own the value', async () => {
    const change = vi.fn()
    render(
      <Tabs defaultValue="a" onValueChange={change}>
        <TabsList label="Views"><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger></TabsList>
        <TabsContent value="a">Panel A</TabsContent><TabsContent value="b">Panel B</TabsContent>
      </Tabs>,
    )
    for (const name of ['B', 'A', 'B']) await userEvent.click(screen.getByRole('tab', { name }))
    expect(change.mock.calls).toEqual([['b'], ['a'], ['b']])
    expect(screen.getByText('Panel B')).toBeTruthy()
  })

  it('asks again each time, when the app owns the value and keeps it', async () => {
    const change = vi.fn()
    render(
      <Tabs value="a" activationMode="manual" onValueChange={change}>
        <TabsList label="Views"><TabsTrigger value="a">A</TabsTrigger><TabsTrigger value="b">B</TabsTrigger></TabsList>
      </Tabs>,
    )
    await userEvent.click(screen.getByRole('tab', { name: 'B' }))
    await userEvent.keyboard('{Enter}')
    expect(change.mock.calls).toEqual([['b'], ['b']])
    expect(screen.getByRole('tab', { name: 'A' }).getAttribute('aria-selected')).toBe('true')
  })

  it('keeps the list\'s ref on its element when the element changes', () => {
    const ref = createRef<HTMLDivElement>()
    const view = (host: React.ReactElement) => <Tabs><TabsList asChild label="Views" ref={ref}>{host}</TabsList></Tabs>
    const { rerender } = render(view(<div />))
    expect(ref.current?.tagName).toBe('DIV')
    rerender(view(<section />))
    expect(ref.current?.tagName).toBe('SECTION')
    expect(ref.current?.isConnected).toBe(true)
  })
})
