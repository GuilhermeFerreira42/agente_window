/**
 * PlatformTerminalBridge — 100% fiel ao VS Code, sem resquícios legados
 * Usa VSCodeTerminal auto-contido que fala WS /pty direto
 * Elimina dependência de platform para evitar tela cinza
 *
 * FIX: Mantém o componente montado mesmo quando oculto para preservar
 * o histórico do xterm (scrollback) e o PID do PTY. Usa CSS display:none
 * em vez de desmontar o componente.
 */

import { useEffect, useState } from 'react';
import { VSCodeTerminal } from './VSCodeTerminal';

interface Props {
  visible: boolean;
  sessionId: string;
  sessionLabel?: string;
  /** C-1/F4 — ver TerminalPanel: sem raiz não há shell (nunca `''`). */
  workspace?: string | null;
  onClose: () => void;
}

export function PlatformTerminalBridge({ visible, sessionId, workspace, onClose }: Props) {
  // Sempre montado para preservar instâncias xterm e scrollback
  return (
    <div style={{ display: visible ? 'contents' : 'none' }}>
      <VSCodeTerminal visible={visible} sessionId={sessionId} workspace={workspace} onClose={onClose} />
    </div>
  );
}
