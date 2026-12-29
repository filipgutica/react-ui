import { createRoot } from 'react-dom/client'

import '@filipgutica/design-system/tokens.css'
import '@filipgutica/design-system/fonts.css'
import '@filipgutica/react-ui/styles.css'
import '@filipgutica/react-ui/charts.css'
import '@filipgutica/react-ui/site.css'
import './docs.css'
import { App } from './app.js'

createRoot(document.getElementById('root')!).render(<App />)
