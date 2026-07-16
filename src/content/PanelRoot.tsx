import React from 'react';
import { SidePanel } from '@/components/layout/SidePanel';
import type { GitHubPRInfo } from '@/utils/github-url';

interface PanelRootProps {
  prInfo: GitHubPRInfo;
  isDark: boolean;
  onClose: () => void;
}

/**
 * The React root rendered inside the panel host element.
 * Wraps SidePanel with the necessary context.
 */
export function PanelRoot({ prInfo, isDark, onClose }: PanelRootProps) {
  return (
    <div className={isDark ? 'dark' : ''} style={{ width: '100%', height: '100%' }}>
      <SidePanel prInfo={prInfo} onClose={onClose} isDark={isDark} />
    </div>
  );
}
