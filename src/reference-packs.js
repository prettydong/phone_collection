import {creditsA,addViewsA} from './refs-a.js'
import {creditsB,addViewsB} from './refs-b.js'
import {creditsC,addViewsC} from './refs-c.js'
import {creditsD,addViewsD} from './refs-d.js'

export const additionalCredits={...creditsA,...creditsB,...creditsC,...creditsD}
export const additionalViews=[addViewsA,addViewsB,addViewsC,addViewsD]
