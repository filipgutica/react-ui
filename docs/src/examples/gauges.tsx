import { Card, CardBody, StatCards } from '@filipgutica/react-ui'
import { Gauge } from '@filipgutica/react-ui/charts'

const percent = (value: number) => `${value}%`

/** In range, a measured zero, no data, past the limit, a range that does not start at zero, a limit of zero, and long numbers. */
export default function Gauges() {
  return (
    <StatCards>
      <Card><CardBody><Gauge label="Shelf space" value={142_000} max={200_000} /></CardBody></Card>
      <Card><CardBody><Gauge label="Late loans" value={0} max={100} formatValue={percent} /></CardBody></Card>
      <Card><CardBody><Gauge label="Battery" value={null} max={100} formatValue={percent} /></CardBody></Card>
      <Card><CardBody><Gauge label="Budget" value={130} max={100} formatValue={percent} /></CardBody></Card>
      <Card><CardBody><Gauge label="Room" value={21.5} min={15} max={25} formatValue={value => `${value} °C`} /></CardBody></Card>
      <Card><CardBody><Gauge label="Spare keys" value={0} max={0} /></CardBody></Card>
      <Card><CardBody><Gauge label="Photos" value={99.99} max={128} formatValue={value => `${value} GB`} /></CardBody></Card>
      <Card><CardBody><Gauge label="Minutes of use, all workshops" value={1_240_500_000} max={2_000_000_000} /></CardBody></Card>
    </StatCards>
  )
}
