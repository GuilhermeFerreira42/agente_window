# Comando para a Arena Continuar a Homologação

## 📋 Resumo da Tarefa
Executar homologação do cenário "edição pendente" no editor central (3 cenários: Cancelar/ESC, Não Salvar/clique, Salvar/Enter) com build de produção isolado, gravando vídeo e trace Playwright para aceite do usuário.

## 🎯 Comando Único para a Arena

```bash
cd /workspace/arena/agente_window && bash project-memory/homologacao-edicao-pendente/executar-homologacao-debian.sh
```

## 📁 O que está no Project Memory

```
project-memory/homologacao-edicao-pendente/
├── README.md                      # Documentação completa
├── edicao_pendente_editor_central.spec.ts   # Test spec Playwright
├── executar-homologacao-edicao-pendente.ps1 # Script Windows (referência)
├── executar-homologacao-debian.sh           # Script Debian (EXECUTAR ESTE)
├── App.tsx                        # Snapshot das mudanças no App.tsx
└── ai-automation-helper.ts        # Helper para IA sem API key
```

## ⚠️ Problema Atual (Pendente Resolução)

**O estado "dirty" (is-dirty) não está sendo detectado no Monaco Editor.**

### Sintomas
- Aba abre corretamente no editor central
- Conteúdo carrega corretamente
- Digitação ocorre (Control+A, Delete, type)
- MAS: aba não recebe classe `is-dirty` nem mostra dirty dot

### Tentativas Feitas
1. ✅ Aumentar waits (3000ms após digitação)
2. ✅ `Control+A` + `Delete` + digitar (vs `Control+Home` + digitar)
3. ✅ Verificar conteúdo carregado antes de digitar
4. ✅ Test helper `__testOpenCentralFileTab` exposto e funcionando
5. ✅ Build de produção e preview isolado funcionando

### Próximos Passos de Debug (para a Arena)
1. **Abrir trace.zip** do Playwright: `npx playwright show-trace <trace.zip>`
2. Verificar se Monaco realmente recebeu a digitação
3. Verificar console do browser por erros
4. Adicionar `console.log` no hook `useFaixaDeAbasNativas.ts` para ver dirty state
5. Verificar se `EditorTab` tem campo `dirty` sendo setado corretamente
6. Testar se `page.keyboard.press('Control+S')` força save/dirty

## 🔧 Ambiente Arena (Debian)

### Pré-requisitos (já devem existir)
- Node.js 26.13.0 em `platform/.runtime/node-v26.13.0-linux-x64/bin/node`
- Chromium em `/usr/bin/chromium`
- ffmpeg no PATH
- Git configurado

### Variáveis de Ambiente Importantes
```bash
export NODE_ENV=test
export VITEST=1
export FS_TEST_ROOT=/tmp/agente-window-.../workspace
export PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium
```

## 📹 Validação de Vídeo (Automática no Script)

O script valida:
- ✅ Arquivo .webm existe
- ✅ ffprobe: width, height, duration, codec
- ✅ Frames I/P detectados (não todo preto)
- ✅ Duração > 1 segundo

## 🎬 Evidências Geradas

Após execução bem-sucedida:
```
Videos/Homologacao-Agente-Window/edicao-pendente-4240dfb-YYYYMMDD-HHMMSS/
├── playwright/
│   ├── edicao_pendente_editor_cen-*/     # 3 pastas (um por cenário)
│   │   ├── test-failed-1.png             # Screenshot se falhar
│   │   ├── error-context.md              # Contexto do erro
│   │   └── trace.zip                     # Trace Playwright
│   └── video.webm                        # Vídeo completo
├── preview.log                           # Log do servidor
└── trace.zip                             # Trace consolidado
```

## 🤖 Automação de IA (Sem API Key)

Como a Arena **não tem chave de API**, use o helper em `ai-automation-helper.ts`:

```typescript
// No test spec, para mockar IA:
import { createAiMock, AI_FIXTURES } from './ai-automation-helper';

test('exemplo com IA', async ({ page }) => {
  const ai = createAiMock(page);
  await ai.mockAiApi();           // Intercepta chamadas de API
  ai.useFixture('save-scenario'); // Usa resposta pré-definida
  
  // A app chama API de IA → recebe resposta mockada
});
```

**Nota**: O teste de homologação atual **NÃO usa IA** - testa apenas o diálogo nativo do editor.

## 📚 Documentação Canônica Relacionada

- `docs/03 - Arquitetura.md` - Editor central vs anexo lateral
- `docs/08 - Testes.md` - Padrões E2E Playwright
- `docs/09 - Build e Deploy.md` - Build produção e preview isolado
- `platform/scripts/preview-isolado.ps1` - Referência preview isolado

## ✅ Checklist de Aceite

- [ ] 3 cenários passam (Cancelar, Não Salvar, Salvar)
- [ ] Vídeo .webm gerado e validado (ffprobe)
- [ ] Trace.zip disponível para cada cenário
- [ ] Usuário assiste vídeo e confirma aceite
- [ ] Push para branch `arena` e `project-memory`

---

**Commit base**: `4240dfb` (branch `arena`) - inclui ajuste timeout 300s
**Última atualização**: 2026-12-10