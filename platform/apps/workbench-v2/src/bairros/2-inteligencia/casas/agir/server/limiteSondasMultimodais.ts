// Compartilhado por TODAS as provas, inclusive a prova de imagem legada.
// Não mantém fila: uma ação posterior explícita pode tentar novamente.
let ativas = 0
let videos = 0
const MAX_ATIVAS = 4

export function reservarSondaMultimodal(video: boolean): (() => void) | undefined {
  if (ativas >= MAX_ATIVAS || (video && videos >= 1)) return undefined
  ativas++
  if (video) videos++
  let liberada = false
  return () => {
    if (liberada) return
    liberada = true
    ativas--
    if (video) videos--
  }
}
