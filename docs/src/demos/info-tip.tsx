import { InfoTip } from '@filipgutica/react-ui'

export default function InfoTipDemo() {
  return (
    <p>
      Requests closed <InfoTip label="About requests closed">A request counts on the day its last item came back.</InfoTip>
    </p>
  )
}
