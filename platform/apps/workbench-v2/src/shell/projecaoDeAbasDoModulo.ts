// ============================================================================
// shell/projecaoDeAbasDoModulo.ts — T4 do saneamento.
//
// `useMemo` da PROJEÇÃO das abas do módulo (FATIA 15 Onda 2c-i / D148) saiu do App.
// O síndico continua dono da versão (`moduloAbasVersao`) porque quem incrementa
// é o handler de eventos — o custo é uma leitura de contador, não DOM. O que
// este hook resolve é o mapeamento `sessionId → abas projetadas`, e o que ele
// NÃO resolve é estado: receber a versão é ler, garantir re-memo
// (`abaDaPonte` é pura, mas não memo) e devolver as abas para a sessão dada.
// ============================================================================
import { useMemo } from 'react'
import { projetarAbasDoModulo } from './ponteAnexo'
import type { Aba } from './abas'
import type { IExplorerSearchModule } from '../modules/explorer-search'

export function useProjecaoDeAbasDoModulo(
  module: IExplorerSearchModule | null,
  sessionId: string,
  moduloAbasVersao: number,
): readonly Aba[] {
  // `moduloAbasVersao` é lido só para invalidar o memo: nenhum corpo usa o
  // valor. O App bumps este contador nos eventos que mudam abas do módulo.
  void moduloAbasVersao
  return useMemo<readonly Aba[]>(() => {
    if (!module) return []
    return projetarAbasDoModulo(sessionId, module.attach.getTabs({ sessionId }))
  }, [module, sessionId, moduloAbasVersao])
}
