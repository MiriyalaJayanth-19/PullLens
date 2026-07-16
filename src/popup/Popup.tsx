import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Brain, Settings, Github, ExternalLink,
  CheckCircle2, AlertCircle, ChevronRight, Shield,
  Zap, Package
} from 'lucide-react';
import '../../src/content/content.css';

interface StoredSettings {
  state: {
    settings: {
      onboardingComplete: boolean;
      llm: { provider: string; model: string; includeDiffs: boolean };
    };
  };
}

function Popup() {
  const [settings, setSettings] = useState<StoredSettings['state']['settings'] | null>(null);
  const [currentTab, setCurrentTab] = useState<chrome.tabs.Tab | null>(null);
  const [isPRPage, setIsPRPage] = useState(false);

  useEffect(() => {
    // Get current tab
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      const tab = tabs[0];
      if (tab) {
        setCurrentTab(tab);
        setIsPRPage(/github\.com\/[^/]+\/[^/]+\/pull\/\d+/.test(tab.url ?? ''));
      }
    });

    // Get stored settings
    chrome.storage.local.get('pulllens-settings', (result) => {
      if (result['pulllens-settings']) {
        try {
          const parsed: StoredSettings = JSON.parse(result['pulllens-settings']);
          setSettings(parsed.state.settings);
        } catch {
          // ignore
        }
      }
    });
  }, []);

  const isConfigured = settings?.onboardingComplete ?? false;

  return (
    <div style={{
      fontFamily: '-apple-system, BlinkMacSystemFont, Segoe UI, Noto Sans, Helvetica, Arial, sans-serif',
      background: '#0d1117',
      color: '#e6edf3',
      width: 340,
      minHeight: 200,
    }}>
      {/* Header */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: 10,
        padding: '14px 16px',
        borderBottom: '1px solid #30363d',
        background: 'linear-gradient(135deg, #6366f1 0%, #8b5cf6 100%)',
      }}>
        <div style={{
          width: 32, height: 32,
          borderRadius: 10,
          background: 'rgba(255,255,255,0.2)',
          display: 'flex', alignItems: 'center', justifyContent: 'center'
        }}>
          <Brain size={18} color="white" />
        </div>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15, color: 'white' }}>PullLens</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.75)' }}>GitHub Review Intelligence</div>
        </div>
      </div>

      <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {/* Status */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '10px 12px',
          borderRadius: 10,
          border: `1px solid ${isPRPage ? '#238636' : '#30363d'}`,
          background: isPRPage ? '#031a0e' : '#161b22',
        }}>
          {isPRPage ? (
            <CheckCircle2 size={16} color="#3fb950" />
          ) : (
            <AlertCircle size={16} color="#8b949e" />
          )}
          <div>
            <div style={{ fontSize: 12, fontWeight: 600, color: isPRPage ? '#3fb950' : '#8b949e' }}>
              {isPRPage ? 'Active on this PR' : 'Navigate to a GitHub PR'}
            </div>
            <div style={{ fontSize: 11, color: '#6e7681', marginTop: 1 }}>
              {isPRPage ? 'Panel is injected and ready' : 'Open any github.com/*/pull/* URL'}
            </div>
          </div>
        </div>

        {/* Config status */}
        <div style={{
          padding: '10px 12px',
          borderRadius: 10,
          border: '1px solid #30363d',
          background: '#161b22',
        }}>
          <div style={{ fontSize: 11, fontWeight: 600, color: '#8b949e', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Configuration
          </div>
          {isConfigured ? (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <ConfigRow icon={<Zap size={12} />} label="Provider" value={settings?.llm.provider ?? '—'} />
              <ConfigRow icon={<Brain size={12} />} label="Model" value={settings?.llm.model ?? '—'} />
              <ConfigRow icon={<Shield size={12} />} label="Diffs" value={settings?.llm.includeDiffs ? 'Included' : 'Excluded'} />
            </div>
          ) : (
            <div style={{ fontSize: 12, color: '#8b949e' }}>
              Not configured. Open a GitHub PR to start onboarding.
            </div>
          )}
        </div>

        {/* Privacy notice */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          gap: 8,
          padding: '8px 12px',
          borderRadius: 8,
          background: 'rgba(99, 102, 241, 0.1)',
          border: '1px solid rgba(99, 102, 241, 0.2)',
        }}>
          <Shield size={13} color="#818dfb" style={{ marginTop: 1, flexShrink: 0 }} />
          <span style={{ fontSize: 11, color: '#818dfb', lineHeight: 1.4 }}>
            100% private — all AI calls go directly from your browser to your chosen provider.
          </span>
        </div>

        {/* Links */}
        <div style={{ display: 'flex', gap: 8 }}>
          <LinkButton
            href="https://github.com"
            icon={<Github size={12} />}
            label="Go to GitHub"
          />
          <LinkButton
            href="https://github.com/features/copilot"
            icon={<ExternalLink size={12} />}
            label="Docs"
          />
        </div>
      </div>

      {/* Footer */}
      <div style={{
        padding: '8px 16px',
        borderTop: '1px solid #30363d',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <span style={{ fontSize: 11, color: '#6e7681' }}>v1.0.0</span>
        <span style={{ fontSize: 11, color: '#6e7681', display: 'flex', alignItems: 'center', gap: 4 }}>
          <Package size={10} />
          PullLens
        </span>
      </div>
    </div>
  );
}

function ConfigRow({ icon, label, value }: { icon: React.ReactNode; label: string; value: string }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#8b949e' }}>
        {icon}
        <span style={{ fontSize: 12 }}>{label}</span>
      </div>
      <span style={{ fontSize: 12, fontWeight: 600, color: '#e6edf3' }}>{value}</span>
    </div>
  );
}

function LinkButton({ href, icon, label }: { href: string; icon: React.ReactNode; label: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 6,
        padding: '6px 10px',
        borderRadius: 8,
        border: '1px solid #30363d',
        background: '#21262d',
        color: '#e6edf3',
        fontSize: 12,
        textDecoration: 'none',
        cursor: 'pointer',
        transition: 'background 0.15s',
      }}
    >
      {icon}
      {label}
    </a>
  );
}

createRoot(document.getElementById('popup-root')!).render(<Popup />);
