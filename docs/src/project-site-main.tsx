import { hydrateRoot } from 'react-dom/client'

import '@filipgutica/design-system/fonts.css'
import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/site.css'
import './project-site.css'
import { ProjectSite } from './project-site.js'

hydrateRoot(document.getElementById('root')!, <ProjectSite />)
