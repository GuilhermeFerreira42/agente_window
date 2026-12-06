from pathlib import Path
r=Path(r'C:\Users\Usuario\Desktop\agente_window\arena\agente_window')
p=r/'platform/apps/workbench-v2/src/modules/explorer-search/ui/attach/Breadcrumbs.tsx';s=p.read_text(encoding='utf-8').replace('FsPort','FileSystemPortLike');p.write_text(s,encoding='utf-8')
p=r/'platform/apps/workbench-v2/src/shell/persistenciaDeAbas.ts';s=p.read_text(encoding='utf-8').replace("const ATTACH_TABS_KEY = 'workbench.attachTabs.v1'", "const ATTACH_TABS_KEY = 'workbench.attachTabs.v1'\nconst GROUPS_KEY = 'workbench.editorGroups.v1'")
s=s.replace('    const tabs = module.attach.getTabs({ sessionId })', '''    const base = sessionId.replace(/#(?:[2-9]\\d*|1\\d+)$/, '')
    if (module.attach.groupIds) {
      const raw = window.localStorage.getItem(GROUPS_KEY)
      const groups = raw ? JSON.parse(raw) : {}
      groups[base] = { order: module.attach.groupIds({ sessionId: base }), focused: module.attach.focusedGroupId?.({ sessionId: base }) }
      window.localStorage.setItem(GROUPS_KEY, JSON.stringify(groups))
    }
    const tabs = module.attach.getTabs({ sessionId })''')
s=s.replace('  const all = loadAttachTabs()\n  for (const [sessionId, tabs] of Object.entries(all))', '''  const all = loadAttachTabs()
  let layouts: Record<string, { order: string[]; focused?: string }> = {}
  try { layouts = JSON.parse(window.localStorage.getItem(GROUPS_KEY) ?? '{}') ?? {} } catch { /* older/corrupt metadata: restore tabs normally */ }
  const entries = Object.entries(all)
  entries.sort(([a], [b]) => {
    const baseA = a.replace(/#(?:[2-9]\\d*|1\\d+)$/, ''), baseB = b.replace(/#(?:[2-9]\\d*|1\\d+)$/, '')
    if (baseA !== baseB) return baseA.localeCompare(baseB)
    const order = layouts[baseA]?.order
    return Array.isArray(order) ? order.indexOf(a) - order.indexOf(b) : a === baseA ? -1 : b === baseB ? 1 : 0
  })
  for (const [sessionId, tabs] of entries)''')
s=s.replace('  }\n}\n', '  }\n}\n')
# Restore focus once all groups were opened. attach.open mutates service synchronously.
s=s.rstrip();s=s[:-1]+'''  for (const [sessionId, layout] of Object.entries(layouts)) {
    if (typeof layout?.focused === 'string') module.attach.focusGroupId?.({ sessionId, groupId: layout.focused })
  }
}
'''
p.write_text(s,encoding='utf-8')
# Snapshot layout on focus/creation/promotion; existing tab snapshots remain canonical.
p=r/'platform/apps/workbench-v2/src/App.tsx';s=p.read_text(encoding='utf-8');needle="if (e.type === 'editor.tabOpened' ||";i=s.index(needle);s=s[:i]+'''if (e.type === 'editor.splitChanged' || e.type === 'editor.focusGroupChanged' || e.type === 'editor.groupPromoted') snapshotAttachTabs(module, e.sessionId)
          '''+s[i:];p.write_text(s,encoding='utf-8')
