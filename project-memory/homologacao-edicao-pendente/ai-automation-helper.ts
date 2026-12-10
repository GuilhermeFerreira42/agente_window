// ==============================================================
// AI Automation Helper para Playwright (Sem API Key)
// ==============================================================
// A Arena não tem chave de API para IA. Use este helper para
// automatizar respostas de IA via Playwright (mocks, fixtures, etc.)
// ==============================================================

import { Page, Locator } from '@playwright/test';

// Tipos para respostas de IA simuladas
export interface AiResponse {
  action: 'save' | 'discard' | 'cancel' | 'custom';
  reason: string;
  customText?: string;
}

// Fixtures de respostas pré-definidas para homologação
export const AI_FIXTURES: Record<string, AiResponse> = {
  'cancel-scenario': {
    action: 'cancel',
    reason: 'Usuário pressionou ESC no diálogo de edição pendente'
  },
  'discard-scenario': {
    action: 'discard',
    reason: 'Usuário clicou em "Não Salvar" no diálogo'
  },
  'save-scenario': {
    action: 'save',
    reason: 'Usuário pressionou Enter (Salvar) no diálogo'
  }
};

/**
 * Simula interação com IA via UI (sem API key)
 * Use quando a aplicação tem botões/ações de IA que precisam ser testadas
 */
export class AiAutomation {
  private page: Page;
  private responseQueue: AiResponse[] = [];

  constructor(page: Page) {
    this.page = page;
  }

  // Enfileirar respostas para consumo sequencial
  queueResponse(response: AiResponse) {
    this.responseQueue.push(response);
  }

  // Usar fixture pré-definida
  useFixture(name: keyof typeof AI_FIXTURES) {
    this.queueResponse(AI_FIXTURES[name]);
  }

  /**
   * Intercepta chamadas de IA e retorna resposta mockada
   * Use route() do Playwright para interceptar fetch/XHR para API de IA
   */
  async mockAiApi() {
    await this.page.route('**/api/ai/**', async (route) => {
      const response = this.responseQueue.shift() || AI_FIXTURES['save-scenario'];
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true, ...response })
      });
    });
  }

  /**
   * Simula clique em botão de IA na UI e aguarda resposta
   * Útil quando a IA é acionada via botão na interface
   */
  async triggerAiAction(buttonSelector: string, expectedResponse?: AiResponse) {
    await this.page.click(buttonSelector);
    
    // Se há resposta esperada, aguarda elemento de resultado
    if (expectedResponse) {
      // Exemplo: aguarda toast, modal, ou mudança de estado
      await this.page.waitForSelector('[data-testid="ai-result"]', { timeout: 5000 });
    }
  }

  /**
   * Preenche input de prompt de IA e envia
   */
  async sendAiPrompt(promptSelector: string, sendSelector: string, prompt: string) {
    await this.page.fill(promptSelector, prompt);
    await this.page.click(sendSelector);
    await this.page.waitForSelector('[data-testid="ai-response"]', { timeout: 10000 });
  }

  /**
   * Verifica se a IA retornou ação esperada
   */
  async expectAiAction(expectedAction: AiResponse['action']) {
    const result = await this.page.locator('[data-testid="ai-action"]').textContent();
    if (result?.includes(expectedAction)) {
      return true;
    }
    throw new Error(`IA retornou ação inesperada: ${result}`);
  }
}

/**
 * Helper para testes que precisam simular decisões de IA
 * sem depender de API externa
 */
export function createAiMock(page: Page) {
  return new AiAutomation(page);
}

// ==============================================================
// EXEMPLO DE USO NO TESTE DE HOMOLOGAÇÃO
// ==============================================================
//
// import { test, expect } from '@playwright/test';
// import { createAiMock, AI_FIXTURES } from './ai-automation-helper';
//
// test('Cenário com IA: Salvar edição pendente', async ({ page }) => {
//   const ai = createAiMock(page);
//   
//   // Mock da API de IA (se a app chama API)
//   await ai.mockAiApi();
//   ai.useFixture('save-scenario');
//   
//   // ... resto do teste
//   // Quando a app chamar API de IA, receberá resposta mockada
// });
//
// test('Cenário com IA via UI: Cancelar edição', async ({ page }) => {
//   const ai = createAiMock(page);
//   
//   // Se a IA é acionada via botão na UI
//   await ai.triggerAiAction('[data-testid="ai-assist-button"]', AI_FIXTURES['cancel-scenario']);
//   
//   // Verifica resultado
//   await ai.expectAiAction('cancel');
// });

// ==============================================================
// PARA TESTES QUE NÃO ENVOLVEM IA DIRETAMENTE
// ==============================================================
// O teste de homologação "edição pendente" NÃO usa IA.
// Ele testa o diálogo nativo do editor (Salvar/Não Salvar/Cancelar).
// Este helper é para FUTUROS testes que precisem de IA.
// ==============================================================