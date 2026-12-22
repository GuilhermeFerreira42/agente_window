import type { ReactNode } from 'react'
import { CheckCircle2, ChevronLeft, Info, X } from 'lucide-react'
import { Panel, PanelGroup, PanelResizeHandle } from 'react-resizable-panels'
import { TerminalPanel } from '../components/TerminalPanel'
import { customViewTitle, type CustomViewId } from '../domain/customView'
import type { SidePaneState } from '../domain/sidePane'
import { ActivityBar } from './activityBar'
import type { LayoutStateApi } from './layoutState'
import { ViewsPanel } from './panel'
import { SideBar } from './sideBar'
import type { PainelMobile } from './useNavegacaoMobile'
import type { useLayoutDoWorkbench } from './useLayoutDoWorkbench'
import type { ViewDescriptor } from './viewRegistry'

type Resizer = Pick<ReturnType<typeof useLayoutDoWorkbench>, 'panelGroupRef' | 'surfaceGroupRef' | 'handlePanelLayout' | 'resetPartSizes'>

interface Props extends Resizer {
  layout: LayoutStateApi
  chat: ReactNode
  editor: ReactNode
  customizationsSurfaceEmbedded: ReactNode
  closeCustomViewGrid: () => void
  customViewActive: boolean
  customViewId?: CustomViewId | null
  isSinglePane: boolean
  isPhone: boolean
  temCamadaMobile: boolean
  mobilePane: PainelMobile
  handleMobileBack: () => void
  showMobileChat: () => void
  mostrarEditorMobile: () => void
  mostrarDetalhesMobile: () => void
  numeroAbas: number
  editorContentVisible: boolean
  editorMaximized: boolean
  sidePaneState: SidePaneState
  tabBarVisible: boolean
  chatCentered: boolean
  activePartSizes: readonly number[]
  sessaoAtiva: string
  panelViews: readonly ViewDescriptor[]
  rightViews: readonly ViewDescriptor[]
  renderShellView: (view: ViewDescriptor) => ReactNode
  terminalVisible: boolean
  sessaoDoTerminal: string
  activeSessionLabel: string
  workspaceDoTerminal?: string | null
  fecharTerminal: () => void
  scmBadge: number
  abrirMenuActivityBar: (x: number, y: number) => void
}

export function WorkbenchMain({
  layout, chat, editor, customizationsSurfaceEmbedded, closeCustomViewGrid, customViewActive, customViewId,
  isSinglePane, isPhone, temCamadaMobile, mobilePane, handleMobileBack, showMobileChat,
  mostrarEditorMobile, mostrarDetalhesMobile, numeroAbas, editorContentVisible, editorMaximized,
  sidePaneState, tabBarVisible, chatCentered, activePartSizes, sessaoAtiva, panelViews, rightViews,
  renderShellView, terminalVisible, sessaoDoTerminal, activeSessionLabel, workspaceDoTerminal,
  fecharTerminal, scmBadge, abrirMenuActivityBar, panelGroupRef, surfaceGroupRef, handlePanelLayout, resetPartSizes,
}: Props) {
  return (
  <div className="main-region" data-activity-bar-position={layout.state.activityBarPosition}>
    <div className="right-section">
      {/* FATIA 15 Onda 3 (D163): `editor-maximized` da COLUNA saiu. As regras CSS que a
          davam efeito saíram na D158, então a classe era inerte; o `data-editor-maximized`
          existia só para alimentá-la. O maximizar do centro é outro
          (`.desktop-surface-group.editor-maximized`, mais abaixo) e continua vivo. */}
      <div className="top-right-section">
        <div className="main-surface" ref={surfaceGroupRef}>
      <div className="mobile-dock-tabs" role="tablist" aria-label="Navegação single-pane">
        {isPhone && temCamadaMobile && (
          <button className="dock-tab dock-back" type="button" aria-label="Voltar navegação" title="Voltar" onClick={() => handleMobileBack()}><ChevronLeft size={13} />Voltar</button>
        )}
        <button className={`dock-tab${mobilePane === 'chat' ? ' is-active' : ''}`} type="button" onClick={showMobileChat}><CheckCircle2 size={13} />Chat</button>
        <button className={`dock-tab${mobilePane === 'editor' ? ' is-active' : ''}`} type="button" onClick={mostrarEditorMobile}><Info size={13} />Editor{numeroAbas > 0 ? ` · ${numeroAbas}` : ''}</button>
        <button className={`dock-tab${mobilePane === 'details' ? ' is-active' : ''}`} type="button" onClick={mostrarDetalhesMobile}><Info size={13} />Detalhes</button>
      </div>
      {customViewActive && customViewId ? (
        // Custom View Grid (LAYOUT.md): full-surface que substitui o
        // conteúdo da sessão. Sessions Part, Editor, Auxiliary Bar e Panel
        // não são renderizados; Title Bar, Sidebar e (no phone) o dock de
        // navegação continuam disponíveis.
        <section
          className="custom-view-grid"
          role="region"
          aria-label={`Custom View: ${customViewTitle(customViewId)}`}
          data-custom-view={customViewId}
        >
          <header className="custom-view-header">
            <h1 className="custom-view-title">{customViewTitle(customViewId)}</h1>
            <button
              className="secondary-button"
              type="button"
              aria-label="Fechar custom view"
              onClick={closeCustomViewGrid}
            >
              <X size={13} />Fechar
            </button>
          </header>
          <div className="custom-view-content">{customizationsSurfaceEmbedded}</div>
        </section>
      ) : (
        <>
      {isSinglePane ? (
        <div className="desktop-surface-group">
          {mobilePane === 'chat' && chat}
          {mobilePane === 'editor' && editor}

        </div>
      ) : (
        // D181: ocultar conserva os donos das abas, mas retira toda a coluna.
        editorContentVisible ? (
          editorMaximized ? (
            <div className={`desktop-surface-group editor-maximized side-pane-${sidePaneState}`}>{editor}</div>
          ) : (
            <PanelGroup
              key={sessaoAtiva}
              ref={panelGroupRef}
              direction="horizontal"
              className={`desktop-surface-group side-pane-${sidePaneState}`}
              onLayout={handlePanelLayout}
              // Sessions Part flexível: o delta de resize da janela vai
              // todo para o chat (ver ResizeObserver acima).
              data-flexible-part="sessions"
            >
              <Panel defaultSize={activePartSizes[0]} minSize={34} order={1}>{chat}</Panel>
              <PanelResizeHandle
                className="workbench-column-sash panel-resize-handle"
                onDoubleClick={resetPartSizes}
                title="Duplo-clique para redistribuir igualmente"
              />
              <Panel defaultSize={activePartSizes[1]} minSize={28} order={2}>{editor}</Panel>
            </PanelGroup>
          )
        ) : tabBarVisible ? (
          // O host permanece montado e invisível; o chat recebe a largura.
          <div className={`desktop-surface-group side-pane-${sidePaneState}`}>
            <div className="chat-region">{chat}</div>
            <div style={{ display: 'none' }} aria-hidden="true">{editor}</div>
          </div>
        ) : (
          // Sem conteúdo de editor e sem abas: o chat é a única superfície da
          // banda central. Centraliza em 950px quando o side pane está fechado
          // (detail-only ainda exibe a barra auxiliar ao lado, renderizada abaixo).
          <div className={`desktop-surface-group side-pane-${sidePaneState}${chatCentered ? ' chat-centered' : ''}`}>
            {chat}
          </div>
        )
      )}
        </>
      )}
        </div>
        {/* FATIA 15 Onda 2c-ii (D151 §2, D155): a COLUNA foi DESLIGADA. O Editor Anexo
            não monta mais aqui — quem hospeda as abas do módulo (arquivo e diff) é o
            contêiner central, e a abertura de arquivo chega lá pela derivação
            `sessionIdDaSuperficie` (D152 §1). A remoção da casca vem no C3, depois de
            esta versão passar pelos gates. */}
        {null}
      </div>
      {/* FATIA-05 5.5 (docs/25 O14): Views Panel = `.part.panel` NOVO acima do terminal, dentro de .right-section.
          Recebe views arrastadas da Side Bar; `display: none` sem views. O terminal abaixo não é tocado. */}
      {!isSinglePane && !customViewActive && (
        <ViewsPanel
          views={panelViews}
          activeViewId={layout.state.panelActiveView}
          onSelect={layout.selectPanelView}
          onDropView={(id, index) => layout.moveView(id, 'panel', index)}
          renderView={renderShellView}
        />
      )}
      {/* D60 / DEBT-06: o contexto de workspace só reinicia a criação de PTYs;
          a chave da sessão permanece estável para não desmontar os shells já abertos.
          Em uma landing sem sessões, o workspace pendente também inicia novos PTYs. */}
      <TerminalPanel
        key={sessaoDoTerminal}
        visible={terminalVisible && !customViewActive}
        sessionId={sessaoDoTerminal}
        sessionLabel={activeSessionLabel}
        workspace={workspaceDoTerminal}
        onClose={fecharTerminal}
      />
    </div>
    {/* FATIA-05 5.1 (docs/24 D1): chassi à DIREITA, depois de .right-section — [centro][AttachArea][Side Bar][Activity Bar]. Desktop only.
        5.4 (RF-10): `activityBarPosition` = left reordena por CSS `order` (activityBar.css) — o DOM não muda. */}
    {!isSinglePane && !customViewActive && (
      <>
        <SideBar
          side={layout.state.activityBarPosition}
          views={rightViews}
          activeViewId={layout.state.activeView}
          visible={layout.state.sideBarVisible}
          width={layout.state.sideBarWidth}
          onWidthChange={layout.setSideBarWidth}
          onResetWidth={layout.resetSideBarWidth}
          onClose={() => layout.setSideBarVisible(false)}
          onToggle={layout.toggleSideBar}
          renderView={renderShellView}
          onDropView={(id, index) => layout.moveView(id, 'sideBar', index)}
        />
        <ActivityBar
          side={layout.state.activityBarPosition}
          views={rightViews}
          activeViewId={layout.state.activeView}
          sideBarVisible={layout.state.sideBarVisible}
          onSelect={layout.selectView}
          badges={{ scm: scmBadge }}
          onContextMenu={abrirMenuActivityBar}
          onDropView={(id, index) => layout.moveView(id, 'sideBar', index)}
        />
      </>
    )}
  </div>
  )
}
