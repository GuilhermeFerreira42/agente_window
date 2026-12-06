from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window');p=r/'platform/apps/workbench-v2/src/modules/explorer-search/core/editor/editorService.ts';s=p.read_text(encoding='utf-8')
s=s.replace("return group.endsWith('#2') ? group.slice(0, -2) : group;", "return group.replace(/#[2-9]\\d*$/, '').replace(/#1\\d+$/, '');")
s=s.replace("this.setFocusGroup({ sessionId: base, side: sessionId.endsWith('#2') ? 'secundario' : 'principal' });", "this.focusGroupId(base, sessionId);")
s=s.replace("this.setFocusGroup({ sessionId: this.logicalSession(input.sessionId), side: input.sessionId.endsWith('#2') ? 'secundario' : 'principal' });", "this.focusGroupId(this.logicalSession(input.sessionId), input.sessionId);")
a=s.index('  /** Um grupo vazio');b=s.index('  /** false = sobraram abas',a)
s=s[:a]+'''  /** Remove grupos vazios e promove a primeira vista restante sem renumerar as outras. */
  private normalizeEmptyGroups(sessionId: string): void {
    let changed = false;
    for (const id of this.groupIds(sessionId).filter(id => id !== sessionId)) {
      if (!this.groups.get(id)?.tabs.length) { this.groups.delete(id); changed = true; }
    }
    const primary = this.groups.get(sessionId);
    if (primary && !primary.tabs.length) {
      const from = this.groupIds(sessionId).find(id => id !== sessionId);
      if (from) {
        const remaining = this.groups.get(from)!;
        primary.tabs = remaining.tabs; primary.active = remaining.active; primary.mru = remaining.mru;
        this.groups.delete(from);
        this.fire({ type: 'editor.groupPromoted', sessionId, fromGroupId: from });
        for (const tab of primary.tabs) {
          this.fire({ type: 'editor.tabClosed', sessionId: from, uri: tab.uri });
          this.fire({ type: 'editor.tabOpened', sessionId, uri: tab.uri, kind: tab.kind, preview: tab.preview });
        }
        this.fire({ type: 'editor.activeChanged', sessionId, uri: primary.active });
        changed = true;
      }
    }
    if (!this.groups.has(this.focusedGroupId(sessionId))) this.focused.set(sessionId, sessionId);
    if (changed) this.fire({ type: 'editor.splitChanged', sessionId, split: this.isSplit(sessionId) });
  }

'''+s[b:]
a=s.index('  isSplit(sessionId:');b=s.index('  /**\n   * Cria o grupo',a)
s=s[:a]+'''  isSplit(sessionId: string): boolean { return this.groupIds(sessionId).length > 1; }

  /** Ordem visual dos grupos; o id histórico #2 continua válido. */
  groupIds(sessionId: string): string[] {
    return [...this.groups.keys()].filter(id => this.logicalSession(id) === sessionId);
  }
  focusedGroupId(sessionId: string): string {
    const id = this.focused.get(sessionId);
    return id && this.groups.has(id) ? id : sessionId;
  }
  focusGroupId(sessionId: string, groupId: string): void {
    if (this.disposed || !this.groupIds(sessionId).includes(groupId) || this.focused.get(sessionId) === groupId) return;
    this.focused.set(sessionId, groupId);
    this.fire({ type: 'editor.focusGroupChanged', sessionId, side: groupId === sessionId ? 'principal' : 'secundario' });
  }

'''+s[b:]
a=s.index('  duplicateToSide(sessionId:');b=s.index('  /** Remove o grupo secundário',a)
s=s[:a]+'''  duplicateToSide(sessionId: string): string | null {
    if (this.disposed) return null;
    const base = this.logicalSession(sessionId), sourceId = this.focusedGroupId(base);
    const source = this.getActive(sourceId);
    if (!source || source.kind !== 'code') return null;
    let number = 2;
    while (this.groups.has(`${base}#${number}`)) number++;
    const targetId = `${base}#${number}`;
    this.pin({ sessionId: sourceId, uri: source.uri });
    const target: Group = { tabs: [{ ...source, preview: false }], active: source.uri, mru: [source.uri] };
    const ordered = [...this.groups.entries()];
    ordered.splice(ordered.findIndex(([id]) => id === sourceId) + 1, 0, [targetId, target]);
    this.groups.clear(); for (const [id, group] of ordered) this.groups.set(id, group);
    this.fire({ type: 'editor.tabOpened', sessionId: targetId, uri: source.uri, kind: source.kind, preview: false });
    this.fire({ type: 'editor.activeChanged', sessionId: targetId, uri: source.uri });
    this.focusGroupId(base, targetId);
    this.fire({ type: 'editor.splitChanged', sessionId: base, split: true });
    return targetId;
  }

  closeGroup(sessionId: string, groupId: string, force = false): boolean {
    const group = this.groups.get(groupId);
    if (!group || !this.groupIds(sessionId).includes(groupId)) return true;
    if (!force && group.tabs.some(tab => tab.dirty && !this.groupIds(sessionId).some(id => id !== groupId && this.groups.get(id)?.tabs.some(other => other.uri === tab.uri)))) return false;
    this.closingGroups.add(sessionId);
    try { for (const tab of [...group.tabs]) this.close({ sessionId: groupId, uri: tab.uri, force: true }); }
    finally { this.closingGroups.delete(sessionId); }
    this.normalizeEmptyGroups(sessionId);
    return true;
  }

'''+s[b:]
a=s.index('  unsplit(input:');b=s.index('  /**\n   * Move uma aba',a)
s=s[:a]+'''  unsplit(input: { sessionId: string; force?: boolean }): boolean {
    const id = this.groupIds(input.sessionId).find(id => id !== input.sessionId);
    return id ? this.closeGroup(input.sessionId, id, input.force) : true;
  }

'''+s[b:]
a=s.index('  setFocusGroup(input:');b=s.index('  /** Em qual grupo',a)
s=s[:a]+'''  setFocusGroup(input: { sessionId: string; side: 'principal' | 'secundario' }): void {
    const id = input.side === 'principal' ? input.sessionId : this.groupIds(input.sessionId).find(id => id !== input.sessionId);
    if (id) this.focusGroupId(input.sessionId, id);
  }

  focusGroupOf(sessionId: string): 'principal' | 'secundario' {
    return this.focusedGroupId(sessionId) === sessionId ? 'principal' : 'secundario';
  }

'''+s[b:];p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/modelResources.ts';s=p.read_text(encoding='utf-8').replace("group.endsWith('#2') ? group.slice(0, -2) : group", "group.replace(/#(?:[2-9]\\d*|1\\d+)$/, '')");s=s.replace("entry.viewStates?.delete(`${event.sessionId}#2`)","[...(entry.viewStates?.keys() ?? [])].filter(id => id !== event.sessionId).forEach(id => entry.viewStates?.delete(id))");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/CodeEditorPane.tsx';s=p.read_text(encoding='utf-8').replace("editor.setFocusGroup({ sessionId: modelSession(sessionId), side: sessionId.endsWith('#2') ? 'secundario' : 'principal' })","editor.focusGroupId(modelSession(sessionId), sessionId)").replace("sessionId.endsWith('#2') && !editor.isSplit(modelSession(sessionId))", "sessionId !== modelSession(sessionId) && !editor.groupIds(modelSession(sessionId)).includes(sessionId)");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/center/editorCommandBridge.tsx';s=p.read_text(encoding='utf-8').replace("import { GRUPO_SECUNDARIO } from '../../core/editor/editorService';\n",'').replace("editor.focusGroupOf(sid) === 'secundario' ? GRUPO_SECUNDARIO(sid) : sid", "editor.focusedGroupId(sid)");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/shell/stableEditorSurface.tsx';s=p.read_text(encoding='utf-8').replace("style={{ display: 'contents' }}", "style={{ display: 'flex', flex: '1 1 0', minWidth: 0, minHeight: 0 }}").replace("element.style.display = 'contents'", "Object.assign(element.style, { display: 'flex', flex: '1 1 0', minWidth: '0', minHeight: '0' })");p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/styles/app.css';s=p.read_text(encoding='utf-8')+'\n/* D180: o portal tem um host real; a superfície ocupa sua caixa em qualquer layout. */\n[data-testid="stable-editor-content"] > .editor-pane { flex: 1 1 0; width: 100%; }\n';p.write_text(s,encoding='utf-8')
print('Modelo de grupos e host dimensionável atualizados.')
