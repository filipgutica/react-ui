import { Gauge } from '@filipgutica/react-ui/charts'

export default function GaugeDemo() {
  return <Gauge label="Shelf space" value={142} max={200} formatValue={value => `${value} m`} />
}
