import { CommandList } from '@filipgutica/react-ui/site'

export default function CommandListDemo() {
  return (
    <CommandList
      items={[
        { command: 'pnpm build', description: 'Builds the package' },
        { command: 'pnpm verify', description: 'Runs every check that CI runs' },
      ]}
    />
  )
}
