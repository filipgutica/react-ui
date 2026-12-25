import { Figure, Score } from '@filipgutica/react-ui'

export default function FigureDemo() {
  return (
    <Figure number={1} caption="Each check stops one kind of problem before review.">
      Tests <Score score={3} /> Types <Score score={2} />
    </Figure>
  )
}
