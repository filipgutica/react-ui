import { SearchField } from '@filipgutica/react-ui'
import { useState } from 'react'

const cities = ['Lisbon', 'Lima', 'Oslo', 'Osaka']

export default function SearchFieldDemo() {
  const [query, setQuery] = useState('')
  const shown = cities.filter(city => city.toLowerCase().includes(query.toLowerCase()))
  return (
    <>
      <SearchField label="Search cities" placeholder="Search cities" value={query} onValueChange={setQuery} />
      <p role="status">{shown.join(', ') || 'No cities match.'}</p>
    </>
  )
}
