from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');p=r/'platform/apps/workbench-v2/src/__tests__/App.test.tsx';s=p.read_text(encoding='utf-8-sig').replace('padrão (300px)','padrão (280px)').replace("toBe('300px')","toBe('280px')");s=s.replace("for (const ausente of ['Plugins', 'Hooks', 'MCP', 'Instructions', 'Prompts'])", "for (const ausente of ['Configurar Hooks', 'Adicionar servidor MCP', 'Instructions', 'Prompts'])");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/bairros/2-inteligencia/casas/personalizacoes/ui/__tests__/PersonalizacoesView.test.tsx';s=p.read_text(encoding='utf-8-sig');start=s.index("  it('a v1 NÃO renderiza");end=s.index("  it('lista a skill real",start);s=s[:start]+'''  it('D182: categorias futuras indicam indisponibilidade sem simular configuração', async () => {
    const user = userEvent.setup()
    mockFetch({ skills: [skill({ nome: 'commit' })] })
    render(<PersonalizacoesView />)
    const regiao = await waitFor(() => tela())
    for (const rotulo of ['Agentes', 'Instruções', 'Hooks', 'Servidores MCP', 'Plugins']) {
      await user.click(within(regiao).getByRole('button', { name: rotulo }))
      expect(within(regiao).getByRole('status')).toHaveTextContent('ainda não está disponível')
      expect(within(regiao).queryByRole('button', { name: 'Nova habilidade' })).not.toBeInTheDocument()
    }
    expect(within(regiao).queryByRole('combobox', { name: 'Selecionar harness' })).not.toBeInTheDocument()
  })

'''+s[end:];p.write_text(s,encoding='utf-8')
b=r.parent/'arena-operacional/feedback-2026-11-08/spec-14-15';old=b/'baseline.mjs';s=old.read_text(encoding='utf-8-sig').replace('antes-lateral','depois-lateral').replace('antes-personalizacoes','depois-personalizacoes');(b/'inspecionar.mjs').write_text(s,encoding='utf-8')
