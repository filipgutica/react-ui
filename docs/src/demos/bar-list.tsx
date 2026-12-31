import { BarList } from '@filipgutica/react-ui'
import { useState } from 'react'

export default function BarListDemo() {
  const [shown, setShown] = useState('all')
  return (
    <BarList
      label="Requests by workshop"
      total={{ value: 'all', label: 'All workshops', amount: 34 }}
      items={[{ value: 'north', label: 'North', amount: 28 }, { value: 'tools', label: 'Tools', amount: 6 }, { value: 'south', label: 'South', amount: 0 }, { value: 'annex', label: 'Annex', amount: null }]}
      value={shown}
      onValueChange={setShown}
    />
  )
}
