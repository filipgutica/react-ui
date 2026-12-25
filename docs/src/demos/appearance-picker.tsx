import { SiteAppearancePicker, useSiteAppearance } from '@filipgutica/react-ui/site'

export default function AppearancePickerDemo() {
  const { choice, chooseAppearance } = useSiteAppearance()
  return <SiteAppearancePicker label="Example color theme" value={choice} onValueChange={chooseAppearance} />
}
