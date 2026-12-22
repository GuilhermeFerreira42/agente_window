import { useEffect, useState } from 'react'
import { AUTOSCROLL_PADRAO, carregarConfig } from '../bairros/2-inteligencia/casas/config'
import { createAgentWorkbenchLayout, readSinglePaneSetting } from '../domain/agentWorkbenchLayout'
import { detectTouch } from '../domain/appRuntime'
import { isPhoneViewport } from '../domain/mobileLayout'

export function usePreferenciasDeApresentacao() {
  const [agentLayout] = useState(() => createAgentWorkbenchLayout({
    singlePaneSetting: typeof window !== 'undefined' ? readSinglePaneSetting(window.localStorage) : true,
    isPhone: typeof window !== 'undefined' && isPhoneViewport({ width: window.innerWidth, touch: detectTouch() }),
  }))
  const [autoScrollChat, setAutoScrollChat] = useState(AUTOSCROLL_PADRAO)

  useEffect(() => {
    carregarConfig().then(config => setAutoScrollChat(config.autoScroll)).catch(() => {})
  }, [])

  return { agentLayout, autoScrollChat, setAutoScrollChat }
}
