import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, ChevronRight, ArrowLeft, ArrowRight, Check,
  Key, Shield, ExternalLink, Zap,
  Eye, EyeOff, Loader2, CheckCircle2, XCircle,
  Bot, Sparkles, Globe, Wrench
} from 'lucide-react';
import { useSettingsStore } from '@/store/settings';
import { getAllProviders, validateAPIKey } from '@/services/ai/router';
import type { LLMProvider } from '@/types';
import { cn } from '@/components/ui/utils';

type Step = 'provider' | 'apikey' | 'model' | 'privacy';
const STEPS: Step[] = ['provider', 'apikey', 'model', 'privacy'];
const STEP_LABELS: Record<Step, string> = {
  provider: 'Choose Provider',
  apikey: 'API Key',
  model: 'Model Setup',
  privacy: 'Privacy',
};

const PROVIDER_ICONS: Record<string, React.ReactNode> = {
  openai: <Bot size={18} />,
  anthropic: <Sparkles size={18} />,
  gemini: <Sparkles size={18} />,
  groq: <Zap size={18} />,
  openrouter: <Globe size={18} />,
  custom: <Wrench size={18} />,
};

export function OnboardingWizard() {
  const { settings, updateLLM, completeOnboarding } = useSettingsStore();
  const [step, setStep] = useState<Step>('provider');
  const [keyValid, setKeyValid] = useState<boolean | null>(null);
  const [validating, setValidating] = useState(false);

  const stepIdx = STEPS.indexOf(step);
  const selectedProvider = getAllProviders().find(p => p.id === settings.llm.provider);

  const goNext = () => {
    const next = STEPS[stepIdx + 1];
    if (next) setStep(next);
  };
  const goPrev = () => {
    const prev = STEPS[stepIdx - 1];
    if (prev) setStep(prev);
  };

  const handleSelectProvider = (providerId: LLMProvider) => {
    const prov = getAllProviders().find(p => p.id === providerId);
    const defaultModel =
      prov?.defaultModels.find(m => m.recommended)?.id ??
      prov?.defaultModels[0]?.id ??
      settings.llm.model;
    updateLLM({ provider: providerId, model: defaultModel });
    setKeyValid(null);
  };

  const validateKey = async () => {
    setValidating(true);
    setKeyValid(null);
    try {
      const valid = await validateAPIKey(
        settings.llm.provider,
        settings.llm.apiKey,
        settings.llm.customEndpoint
      );
      setKeyValid(valid);
      if (valid) setTimeout(goNext, 700);
    } catch {
      setKeyValid(false);
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[var(--pl-bg)] text-[var(--pl-text)]">
      {/* Progress Indicator */}
      <div className="px-4 pt-4 pb-2">
        <div className="flex items-center justify-between mb-3">
          {STEPS.map((s, i) => {
            const isCompleted = i < stepIdx;
            const isActive = i === stepIdx;

            return (
              <React.Fragment key={s}>
                <div
                  className={cn(
                    'flex items-center justify-center w-6 h-6 rounded-full text-[11px] font-bold transition-all shrink-0 border',
                    isCompleted || isActive
                      ? 'bg-[var(--pl-accent)] border-[var(--pl-accent)] text-white'
                      : 'bg-[var(--pl-surface)] border-[var(--pl-border)] text-[var(--pl-text-muted)]'
                  )}
                >
                  {isCompleted ? <Check size={12} className="stroke-[3]" /> : i + 1}
                </div>

                {i < STEPS.length - 1 && (
                  <div className="flex-1 px-1.5">
                    <div
                      className={cn(
                        'h-[2px] rounded-full transition-all w-full',
                        isCompleted ? 'bg-[var(--pl-accent)]' : 'bg-[var(--pl-border)]'
                      )}
                    />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>

        <div className="text-[10px] font-bold text-[var(--pl-accent)] tracking-wider uppercase">
          Step {stepIdx + 1} of {STEPS.length} &middot; {STEP_LABELS[step]}
        </div>
      </div>

      {/* Step Content */}
      <div className="flex-1 overflow-y-auto px-4 pb-4">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 14 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -14 }}
            transition={{ duration: 0.18 }}
          >
            {step === 'provider' && (
              <ProviderStep
                selected={settings.llm.provider}
                onSelect={handleSelectProvider}
              />
            )}
            {step === 'apikey' && (
              <ApiKeyStep
                provider={settings.llm.provider}
                apiKey={settings.llm.apiKey}
                customEndpoint={settings.llm.customEndpoint}
                onKeyChange={(k) => { updateLLM({ apiKey: k }); setKeyValid(null); }}
                onEndpointChange={(e) => updateLLM({ customEndpoint: e })}
                keyValid={keyValid}
                validating={validating}
              />
            )}
            {step === 'model' && (
              <ModelStep
                provider={settings.llm.provider}
                model={settings.llm.model}
                temperature={settings.llm.temperature}
                onModelChange={(m) => updateLLM({ model: m })}
                onTemperatureChange={(t) => updateLLM({ temperature: t })}
              />
            )}
            {step === 'privacy' && (
              <PrivacyStep
                includeDiffs={settings.llm.includeDiffs}
                maxDiffLines={settings.llm.maxDiffLines}
                cacheDuration={settings.llm.cacheDurationHours}
                providerName={selectedProvider?.name ?? settings.llm.provider}
                onIncludeDiffsChange={(v) => updateLLM({ includeDiffs: v })}
                onMaxDiffLinesChange={(v) => updateLLM({ maxDiffLines: v })}
                onCacheDurationChange={(v) => updateLLM({ cacheDurationHours: v })}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Actions */}
      <div className="px-4 py-3 flex items-center gap-2.5 bg-[var(--pl-bg)] shrink-0">
        {stepIdx > 0 && (
          <button
            onClick={goPrev}
            className="flex items-center gap-1.5 bg-[var(--pl-surface)] border border-[var(--pl-border)] hover:bg-[var(--pl-surface-2)] text-[var(--pl-text)] px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-colors active:scale-[0.98] cursor-pointer"
          >
            <ArrowLeft size={13} />
            Back
          </button>
        )}

        {step === 'apikey' ? (
          <button
            onClick={validateKey}
            disabled={!settings.llm.apiKey || validating}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[var(--pl-accent)] hover:bg-[var(--pl-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors shadow-sm active:scale-[0.98] cursor-pointer"
          >
            {validating ? <Loader2 size={14} className="animate-spin" /> : keyValid ? <CheckCircle2 size={14} /> : <Key size={13} />}
            {keyValid ? 'Verified!' : 'Verify Key'}
          </button>
        ) : step === 'privacy' ? (
          <button
            onClick={completeOnboarding}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[var(--pl-accent)] hover:bg-[var(--pl-accent-hover)] text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <Zap size={13} className="fill-current" />
            Start Reviewing
          </button>
        ) : (
          <button
            onClick={goNext}
            disabled={step === 'provider' && !settings.llm.provider}
            className="flex-1 flex items-center justify-center gap-1.5 bg-[var(--pl-accent)] hover:bg-[var(--pl-accent-hover)] disabled:opacity-50 disabled:cursor-not-allowed text-white px-4 py-2.5 rounded-xl text-xs font-bold transition-colors shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <span>
              {step === 'provider' && selectedProvider
                ? `Continue with ${selectedProvider.name}`
                : 'Continue'}
            </span>
            <ArrowRight size={13} />
          </button>
        )}
      </div>
    </div>
  );
}

// ─── Step Components ──────────────────────────────────────────────────────────

function ProviderStep({ selected, onSelect }: { selected: LLMProvider; onSelect: (p: LLMProvider) => void }) {
  const providers = getAllProviders();
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-[var(--pl-text)] tracking-tight">
          Choose your AI provider
        </h2>
        <p className="text-xs text-[var(--pl-text-muted)] leading-relaxed mt-1">
          Your API key stays in local Chrome storage and talks directly to your provider.
        </p>
      </div>

      <div className="space-y-2">
        {providers.map((p) => {
          const isSelected = selected === p.id;
          return (
            <button
              key={p.id}
              onClick={() => onSelect(p.id)}
              className={cn(
                'flex items-center gap-3 p-3 rounded-xl border transition-all text-left w-full cursor-pointer shadow-xs',
                isSelected
                  ? 'border-[var(--pl-accent)] bg-[var(--pl-surface)] ring-1 ring-[var(--pl-accent)]'
                  : 'border-[var(--pl-border)] bg-[var(--pl-surface)] hover:border-[var(--pl-text-subtle)]'
              )}
            >
              <div
                className={cn(
                  'w-9 h-9 rounded-xl flex items-center justify-center shrink-0 transition-colors',
                  isSelected
                    ? 'bg-[var(--pl-accent)] text-white'
                    : 'bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)]'
                )}
              >
                {PROVIDER_ICONS[p.id] || <Brain size={18} />}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-xs font-bold text-[var(--pl-text)]">{p.name}</div>
                <p className="text-[11px] text-[var(--pl-text-muted)] truncate mt-0.5">
                  {p.description}
                </p>
              </div>
              <div className="shrink-0">
                {isSelected ? (
                  <span className="w-5 h-5 rounded-full border border-[var(--pl-accent)] text-[var(--pl-accent)] flex items-center justify-center">
                    <Check size={12} />
                  </span>
                ) : (
                  <ChevronRight size={15} className="text-[var(--pl-text-subtle)]" />
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ApiKeyStep({
  provider, apiKey, customEndpoint,
  onKeyChange, onEndpointChange, keyValid, validating
}: {
  provider: LLMProvider;
  apiKey: string;
  customEndpoint?: string;
  onKeyChange: (k: string) => void;
  onEndpointChange: (e: string) => void;
  keyValid: boolean | null;
  validating: boolean;
}) {
  const [showKey, setShowKey] = useState(false);
  const prov = getAllProviders().find(p => p.id === provider)!;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[var(--pl-text)] tracking-tight">
          Enter your {prov.name} API key
        </h2>
        <p className="text-xs text-[var(--pl-text-muted)] leading-relaxed mt-1 mb-2.5">
          Stored securely in Chrome local storage and never sent to PullLens servers.
        </p>
        <a
          href={prov.docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--pl-accent)] hover:underline"
        >
          <ExternalLink size={12} />
          Get your {prov.name} API key
        </a>
      </div>

      {/* Key input */}
      <div className="space-y-1.5">
        <label className="text-xs font-bold text-[var(--pl-text)]">
          {prov.name} API Key
        </label>
        <div
          className={cn(
            'flex items-center gap-2.5 border rounded-xl px-3.5 py-2.5 transition-colors bg-[var(--pl-surface)] shadow-xs',
            keyValid === true
              ? 'border-[#10b981]'
              : keyValid === false
              ? 'border-[#dc2626]'
              : 'border-[var(--pl-border)] focus-within:border-[var(--pl-accent)]'
          )}
        >
          <Key size={14} className="text-[var(--pl-text-muted)] shrink-0" />
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={e => onKeyChange(e.target.value)}
            placeholder={`${prov.name} API key...`}
            className="flex-1 bg-transparent text-xs text-[var(--pl-text)] outline-none font-mono placeholder:text-[var(--pl-text-subtle)] min-w-0"
            autoComplete="off"
          />
          {keyValid === true && <CheckCircle2 size={15} className="text-[#10b981] shrink-0" />}
          {keyValid === false && <XCircle size={15} className="text-[#dc2626] shrink-0" />}
          {validating && <Loader2 size={15} className="animate-spin text-[var(--pl-text-muted)] shrink-0" />}
          <button
            onClick={() => setShowKey(!showKey)}
            className="text-[var(--pl-text-muted)] hover:text-[var(--pl-text)] transition-colors shrink-0 cursor-pointer"
          >
            {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
        {keyValid === false && (
          <p className="text-xs font-semibold text-[#dc2626] mt-1">
            Invalid key. Please check and try again.
          </p>
        )}
      </div>

      {/* Custom endpoint */}
      {provider === 'custom' && (
        <div className="space-y-1.5">
          <label className="text-xs font-bold text-[var(--pl-text)]">
            Endpoint URL
          </label>
          <input
            type="text"
            value={customEndpoint ?? ''}
            onChange={e => onEndpointChange(e.target.value)}
            placeholder="http://localhost:11434/v1/chat/completions"
            className="w-full border border-[var(--pl-border)] rounded-xl px-3.5 py-2.5 text-xs bg-[var(--pl-surface)] text-[var(--pl-text)] outline-none font-mono focus:border-[var(--pl-accent)] transition-colors"
          />
        </div>
      )}

      {/* Privacy callout */}
      <div className="flex items-start gap-2.5 p-3.5 bg-[var(--pl-accent-soft)] border border-[var(--pl-accent-soft-border)] rounded-xl">
        <Shield size={16} className="text-[var(--pl-accent)] mt-0.5 shrink-0" />
        <p className="text-[11px] leading-relaxed text-[var(--pl-accent-soft-text)]">
          API calls go directly from your browser to {prov.name}. PullLens never sees your code or API key.
        </p>
      </div>
    </div>
  );
}

function ModelStep({
  provider, model, temperature,
  onModelChange, onTemperatureChange
}: {
  provider: LLMProvider;
  model: string;
  temperature: number;
  onModelChange: (m: string) => void;
  onTemperatureChange: (t: number) => void;
}) {
  const prov = getAllProviders().find(p => p.id === provider)!;

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-[var(--pl-text)] tracking-tight">
          Configure model
        </h2>
        <p className="text-xs text-[var(--pl-text-muted)] leading-relaxed mt-1">
          Choose a model and tune how focused or exploratory the review tone should be.
        </p>
      </div>

      {/* Model selection */}
      <div className="space-y-2">
        {prov.defaultModels.map(m => {
          const isSelected = model === m.id;
          return (
            <button
              key={m.id}
              onClick={() => onModelChange(m.id)}
              className={cn(
                'w-full flex items-center justify-between p-3.5 rounded-xl border transition-all text-left cursor-pointer shadow-xs',
                isSelected
                  ? 'border-[var(--pl-accent)] bg-[var(--pl-surface)] ring-1 ring-[var(--pl-accent)]'
                  : 'border-[var(--pl-border)] bg-[var(--pl-surface)] hover:border-[var(--pl-text-subtle)]'
              )}
            >
              <div className="flex flex-col gap-0.5 min-w-0 pr-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold text-[var(--pl-text)]">
                    {m.name}
                  </span>
                  {m.recommended && (
                    <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-[var(--pl-surface-2)] text-[var(--pl-text-muted)] border border-[var(--pl-border)]">
                      Recommended
                    </span>
                  )}
                </div>
                <div className="text-[11px] font-mono text-[var(--pl-text-muted)]">
                  {(m.contextWindow / 1000).toFixed(0)}k context
                  {m.costPer1kTokens ? ` · $${m.costPer1kTokens}/1k` : ''}
                </div>
              </div>
              <div
                className={cn(
                  'w-5 h-5 rounded-full flex items-center justify-center shrink-0 border transition-colors',
                  isSelected
                    ? 'border-[var(--pl-accent)] text-[var(--pl-accent)]'
                    : 'border-[var(--pl-border)]'
                )}
              >
                {isSelected && <Check size={12} />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Temperature */}
      <div className="rounded-xl bg-[var(--pl-surface)] border border-[var(--pl-border)] p-3.5 space-y-2.5 shadow-xs">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[var(--pl-text)]">
            Temperature
          </label>
          <span className="text-[11px] font-mono bg-[var(--pl-surface-2)] border border-[var(--pl-border)] px-2 py-0.5 rounded-md text-[var(--pl-text)]">
            {temperature}
          </span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={temperature}
          onChange={e => onTemperatureChange(parseFloat(e.target.value))}
          style={{
            background: `linear-gradient(to right, var(--pl-accent) ${temperature * 100}%, var(--pl-border) ${temperature * 100}%)`,
          }}
          className="w-full cursor-pointer"
        />
        <div className="flex justify-between text-[10px] font-semibold text-[var(--pl-text-muted)] uppercase tracking-wider">
          <span>Focused (0)</span>
          <span>Creative (1)</span>
        </div>
      </div>
    </div>
  );
}

function PrivacyStep({
  includeDiffs, maxDiffLines, cacheDuration, providerName,
  onIncludeDiffsChange, onMaxDiffLinesChange, onCacheDurationChange
}: {
  includeDiffs: boolean;
  maxDiffLines: number;
  cacheDuration: number;
  providerName: string;
  onIncludeDiffsChange: (v: boolean) => void;
  onMaxDiffLinesChange: (v: number) => void;
  onCacheDurationChange: (v: number) => void;
}) {
  return (
    <div className="space-y-3">
      <div>
        <h2 className="text-lg font-bold text-[var(--pl-text)] tracking-tight">
          Privacy preferences
        </h2>
        <p className="text-xs text-[var(--pl-text-muted)] leading-relaxed mt-1">
          All AI requests go directly to {providerName}. Choose what context is included.
        </p>
      </div>

      {/* Include diffs */}
      <div className="flex items-start gap-3 p-3.5 bg-[var(--pl-surface)] rounded-xl border border-[var(--pl-border)] shadow-xs">
        <input
          type="checkbox"
          id="include-diffs"
          checked={includeDiffs}
          onChange={e => onIncludeDiffsChange(e.target.checked)}
          className="mt-0.5 accent-[var(--pl-accent)] w-4 h-4 cursor-pointer rounded"
        />
        <div>
          <label htmlFor="include-diffs" className="text-xs font-bold text-[var(--pl-text)] cursor-pointer">
            Include file diffs in analysis
          </label>
          <p className="text-[11px] text-[var(--pl-text-muted)] mt-1 leading-relaxed">
            Recommended. Sends code diffs to your AI provider for deeper analysis. Disable for sensitive repos.
          </p>
        </div>
      </div>

      {/* Max diff lines */}
      {includeDiffs && (
        <div className="space-y-2.5 p-3.5 bg-[var(--pl-surface)] rounded-xl border border-[var(--pl-border)] shadow-xs">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[var(--pl-text)]">
              Max diff lines per file
            </label>
            <span className="text-[11px] font-mono bg-[var(--pl-surface-2)] border border-[var(--pl-border)] px-2 py-0.5 rounded-md text-[var(--pl-text)]">
              {maxDiffLines}
            </span>
          </div>
          <input
            type="range"
            min="50"
            max="500"
            step="50"
            value={maxDiffLines}
            onChange={e => onMaxDiffLinesChange(parseInt(e.target.value))}
            style={{
              background: `linear-gradient(to right, var(--pl-accent) ${((maxDiffLines - 50) / 450) * 100}%, var(--pl-border) ${((maxDiffLines - 50) / 450) * 100}%)`,
            }}
            className="w-full cursor-pointer"
          />
          <div className="flex justify-between text-[10px] font-semibold text-[var(--pl-text-muted)] uppercase tracking-wider">
            <span>Cheaper (50)</span>
            <span>More context (500)</span>
          </div>
        </div>
      )}

      {/* Cache duration */}
      <div className="space-y-2.5 p-3.5 bg-[var(--pl-surface)] rounded-xl border border-[var(--pl-border)] shadow-xs">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[var(--pl-text)]">
            Cache results for
          </label>
          <span className="text-[11px] font-mono bg-[var(--pl-surface-2)] border border-[var(--pl-border)] px-2 py-0.5 rounded-md text-[var(--pl-text)]">
            {cacheDuration}h
          </span>
        </div>
        <input
          type="range"
          min="1"
          max="72"
          step="1"
          value={cacheDuration}
          onChange={e => onCacheDurationChange(parseInt(e.target.value))}
          style={{
            background: `linear-gradient(to right, var(--pl-accent) ${((cacheDuration - 1) / 71) * 100}%, var(--pl-border) ${((cacheDuration - 1) / 71) * 100}%)`,
          }}
          className="w-full cursor-pointer"
        />
        <p className="text-[11px] text-[var(--pl-text-muted)] leading-relaxed">
          Re-visiting the same PR within this window uses cached results with zero API cost.
        </p>
      </div>

      {/* Final privacy notice */}
      <div className="p-3.5 bg-[var(--pl-accent-soft)] border border-[var(--pl-accent-soft-border)] rounded-xl flex items-start gap-2.5">
        <Shield size={16} className="text-[var(--pl-accent)] mt-0.5 shrink-0" />
        <div className="text-[11px] text-[var(--pl-accent-soft-text)] leading-relaxed">
          <strong className="font-bold uppercase tracking-wider text-[10px] block mb-0.5">
            100% Private
          </strong>
          No code or PR data is ever sent to PullLens servers. All requests go straight to your chosen provider.
        </div>
      </div>
    </div>
  );
}
