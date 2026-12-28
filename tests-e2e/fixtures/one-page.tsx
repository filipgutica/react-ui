import '@filipgutica/react-ui/tokens.css'
import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/site.css'
import '../../docs/src/project-site.css'
import { hydrateRoot } from 'react-dom/client'

import { ProjectSite } from '../../docs/src/project-site.js'

hydrateRoot(document.getElementById('root')!, <ProjectSite onePage projectsUrl={null} />)
