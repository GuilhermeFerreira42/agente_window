from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/center/CenterCodeEditor.tsx';s=p.read_text(encoding='utf-8').replace("uri: WorkspaceUri; alvo?: 'aba' | 'divisao'", "uri: WorkspaceUri; groupId?: string; alvo?: 'aba' | 'divisao'")
a=s.index('  const [dividido,');b=s.index('  // Breadcrumb:',a) if '  // Breadcrumb:' in s[a:] else -1
start=s.index('  const [dividido,');end=s.index('  const [trilha,',start)
old=s[start:end]
s=s[:start]+'''  const dividido = !!splitCapabilities && editor.isSplit(sessionId);
  const fecharDivisao = (groupId = editor.groupIds(sessionId).find(id => id !== sessionId)) => {
    if (!groupId) return;
    if (editor.closeGroup(sessionId, groupId)) return;
    const suja = editor.getTabs(groupId).find(tab => tab.dirty && !editor.groupIds(sessionId).some(id => id !== groupId && editor.getTabs(id).some(other => other.uri === tab.uri)));
    if (suja) setDialog({ kind: 'save', uri: suja.uri, groupId, alvo: 'divisao' });
  };

'''+s[end:]
s=s.replace('<div className="editor-container">\n        {isDiffActive', '<div className="editor-container">\n        {isDiffActive')
# Move breadcrumb into the primary column, so each group owns its path.
a=s.index('      {activeUri && (');b=s.index('      <div className="editor-container">',a);crumb=s[a:b];s=s[:a]+s[b:];pos=s.index('      <div className="editor-container">')+len('      <div className="editor-container">');s=s[:pos]+'\n'+crumb+s[pos:]
s=s.replace("{dividido && (\n        <CenterSplitPane", "{dividido && editor.groupIds(sessionId).filter(id => id !== sessionId).map(groupId => (\n        <CenterSplitPane\n          key={groupId}\n          groupId={groupId}")
s=s.replace('onCloseSplit={fecharDivisao}', 'onCloseSplit={() => fecharDivisao(groupId)}').replace("onFocusSide={() => splitCapabilities?.setFocusSide('secundario')}", "onFocusSide={() => editor.focusGroupId(sessionId, groupId)}")
s=s.replace('      )}\n\n      {dialog?.kind', '      ))}\n\n      {dialog?.kind',1)
s=s.replace('const { uri: u, alvo } = dialog;', 'const { uri: u, alvo, groupId } = dialog;').replace("if (alvo === 'divisao') fecharDivisao();", "if (alvo === 'divisao') fecharDivisao(groupId);")
s=s.replace('sessionId: editor.groupIdOf(sessionId, u) ?? sessionId', 'sessionId: groupId ?? editor.groupIdOf(sessionId, u) ?? sessionId')
s=s.replace('<Breadcrumbs root={(workspaceRoot ?? activeUri) as WorkspaceUri} uri={activeUri as WorkspaceUri} />','<Breadcrumbs root={(workspaceRoot ?? activeUri) as WorkspaceUri} uri={activeUri as WorkspaceUri} fs={fs} onOpen={uri => editor.open({ sessionId, uri, kind: \'code\', pinned: true })} />')
p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/center/CenterSplitPane.tsx';s=p.read_text(encoding='utf-8').replace("import { BookOpen }", "import { BookOpen, Columns2 }").replace('  sessionId: string;\n', '  sessionId: string;\n  groupId?: string;\n',1).replace('editor, sessionId, fs,', 'editor, sessionId, groupId, fs,',1).replace('const grupoId = GRUPO_SECUNDARIO(sessionId);','const grupoId = groupId ?? GRUPO_SECUNDARIO(sessionId);')
s=s.replace('          <>\n', '''          <>
          {onWorkbenchCommand && <button className="toolbar-button" type="button" title="Dividir editor" aria-label="Dividir editor" onClick={() => onWorkbenchCommand('workbench.action.splitEditor')}><Columns2 size={14} /></button>}
''',1)
s=s.replace('<Breadcrumbs root={(workspaceRoot ?? activeUri) as WorkspaceUri} uri={activeUri as WorkspaceUri} />','<Breadcrumbs root={(workspaceRoot ?? activeUri) as WorkspaceUri} uri={activeUri as WorkspaceUri} fs={fs} onOpen={uri => editor.open({ sessionId: grupoId, uri, kind: \'code\', pinned: true })} />')
p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/contract.ts';s=p.read_text(encoding='utf-8').replace("  duplicateToSide?(input: { sessionId: string }): string | null;", """  duplicateToSide?(input: { sessionId: string }): string | null;
  /** D180: grupos em ordem visual e foco explícito; lados legados permanecem. */
  groupIds?(input: { sessionId: string }): string[];
  focusedGroupId?(input: { sessionId: string }): string;
  focusGroupId?(input: { sessionId: string; groupId: string }): void;""");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/index.ts';s=p.read_text(encoding='utf-8').replace('  attachApi.focusSideOf = (input) => editorService.focusGroupOf(input.sessionId);', '''  attachApi.focusSideOf = (input) => editorService.focusGroupOf(input.sessionId);
  attachApi.groupIds = input => editorService.groupIds(input.sessionId);
  attachApi.focusedGroupId = input => editorService.focusedGroupId(input.sessionId);
  attachApi.focusGroupId = input => editorService.focusGroupId(input.sessionId, input.groupId);''');p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/App.tsx';s=p.read_text(encoding='utf-8').replace("onSplit={() => { explorerModule?.attach.setFocusSide?.({ sessionId: activeSession.id, side: 'principal' }); handleSplitEditor() }}", "onSplit={handleSplitEditor}");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/center/center.css';s=p.read_text(encoding='utf-8').replace('.explorer-viewlet.attach-viewlet.center-code-editor.is-split > .center-breadcrumbs { display: none; }','');s+='\n/* D180: grupos sucessivos conservam área utilizável e rolagem horizontal. */\n.explorer-viewlet.attach-viewlet.center-code-editor.is-split { overflow-x: auto; }\n.explorer-viewlet.attach-viewlet.center-code-editor.is-split > .editor-container,\n.explorer-viewlet.attach-viewlet.center-code-editor.is-split > .center-split-pane { min-width: 220px; }\n';p.write_text(s,encoding='utf-8')
print('Painéis adicionais usam os componentes existentes.')
