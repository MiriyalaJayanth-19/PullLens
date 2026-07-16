import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Brain, ChevronRight, ChevronLeft, Check,
  Key, Sliders, Shield, ExternalLink, Zap,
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
  openai: <Bot size={24} className="text-[#6366f1]" />,
  anthropic: <Sparkles size={24} className="text-[#6366f1]" />,
  gemini: <Sparkles size={24} className="text-[#6366f1]" />,
  groq: <Zap size={24} className="text-[#6366f1]" />,
  openrouter: <Globe size={24} className="text-[#6366f1]" />,
  custom: <Wrench size={24} className="text-[#636c76]" />
};

export function OnboardingWizard() {
  const { settings, updateLLM, completeOnboarding } = useSettingsStore();
  const [step, setStep] = useState<Step>('provider');
  const [keyValid, setKeyValid] = useState<boolean | null>(null);
  const [validating, setValidating] = useState(false);

  const stepIdx = STEPS.indexOf(step);

  const goNext = () => {
    const next = STEPS[stepIdx + 1];
    if (next) setStep(next);
  };
  const goPrev = () => {
    const prev = STEPS[stepIdx - 1];
    if (prev) setStep(prev);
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
      if (valid) setTimeout(goNext, 800);
    } catch {
      setKeyValid(false);
    } finally {
      setValidating(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-[#0b1326] text-[#f8fafc]">
      {/* Progress Indicator */}
      <div className="px-6 pt-6 pb-4">
        <div className="flex items-center justify-between mb-4">
          {STEPS.map((s, i) => {
            const isCompleted = i < stepIdx;
            const isActive = i === stepIdx;
            
            return (
              <React.Fragment key={s}>
                {/* Circle */}
                <div className={cn(
                  'flex items-center justify-center w-7 h-7 rounded-full text-[10px] font-bold transition-all shrink-0 border-2',
                  isCompleted
                    ? 'bg-[#10b981] border-[#10b981] text-white'
                    : isActive
                    ? 'bg-[#6366f1]/20 border-[#6366f1] text-[#6366f1]'
                    : 'bg-[#131b2e] border-[#31394d] text-[#94a3b8]'
                )}>
                  {isCompleted ? <Check size={14} className="stroke-[3]" /> : i + 1}
                </div>
                
                {/* Connecting Line */}
                {i < STEPS.length - 1 && (
                  <div className="flex-1 px-2">
                    <div className={cn(
                      'h-[3px] rounded-full transition-all w-full',
                      isCompleted ? 'bg-[#10b981]' : isActive ? 'bg-[#6366f1]/50' : 'bg-[#31394d]'
                    )} />
                  </div>
                )}
              </React.Fragment>
            );
          })}
        </div>
        
        <div className="text-[10px] font-bold text-[#94a3b8] tracking-widest uppercase mb-1">
          Step {stepIdx + 1} of {STEPS.length}: {STEP_LABELS[step]}
        </div>
      </div>

      {/* Step Content */}
      <div className="flex-1 overflow-y-auto px-6 pb-6">
        <AnimatePresence mode="wait">
          <motion.div
            key={step}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.2 }}
          >
            {step === 'provider' && (
              <ProviderStep
                selected={settings.llm.provider}
                onSelect={(p) => { updateLLM({ provider: p }); setKeyValid(null); }}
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
                maxTokens={settings.llm.maxTokens}
                onModelChange={(m) => updateLLM({ model: m })}
                onTemperatureChange={(t) => updateLLM({ temperature: t })}
                onMaxTokensChange={(t) => updateLLM({ maxTokens: t })}
              />
            )}
            {step === 'privacy' && (
              <PrivacyStep
                includeDiffs={settings.llm.includeDiffs}
                maxDiffLines={settings.llm.maxDiffLines}
                cacheDuration={settings.llm.cacheDurationHours}
                onIncludeDiffsChange={(v) => updateLLM({ includeDiffs: v })}
                onMaxDiffLinesChange={(v) => updateLLM({ maxDiffLines: v })}
                onCacheDurationChange={(v) => updateLLM({ cacheDurationHours: v })}
              />
            )}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Navigation Footer */}
      <div className="px-6 py-4 border-t border-[#131b2e] flex items-center gap-3 bg-[#0b1326]">
        {stepIdx > 0 && (
          <button onClick={goPrev} className="flex items-center gap-1.5 bg-transparent border border-[#31394d] hover:bg-[#131b2e] text-[#f8fafc] px-4 py-2.5 rounded text-xs font-bold transition-colors active:scale-95">
            <ChevronLeft size={14} />
            Back
          </button>
        )}
        <div className="flex-1" />
        
        {step === 'apikey' ? (
          <button
            onClick={validateKey}
            disabled={!settings.llm.apiKey || validating}
            className="flex items-center gap-1.5 bg-[#6366f1] hover:bg-[#4f46e5] disabled:bg-[#6366f1]/40 disabled:cursor-not-allowed text-white px-4 py-2.5 rounded text-xs font-bold transition-colors shadow-sm active:scale-95"
          >
            {validating ? <Loader2 size={14} className="animate-spin" /> : keyValid ? <CheckCircle2 size={14} /> : <Key size={14} />}
            {keyValid ? 'Verified!' : 'Verify Key'}
          </button>
        ) : step === 'privacy' ? (
          <button
            onClick={completeOnboarding}
            className="flex items-center gap-1.5 bg-[#6366f1] hover:bg-[#4f46e5] text-white px-4 py-2.5 rounded text-xs font-bold transition-colors shadow-sm active:scale-95"
          >
            Start Reviewing
            <Zap size={14} className="fill-current" />
          </button>
        ) : (
          <button
            onClick={goNext}
            disabled={step === 'provider' && !settings.llm.provider}
            className="flex items-center gap-1.5 bg-[#6366f1] hover:bg-[#4f46e5] disabled:bg-[#6366f1]/40 disabled:cursor-not-allowed text-white px-4 py-2.5 rounded text-xs font-bold transition-colors shadow-sm active:scale-95"
          >
            Continue
            <ChevronRight size={14} />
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
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-bold text-[#f8fafc] mb-2 tracking-tight">
          Choose your AI provider
        </h2>
        <p className="text-xs text-[#94a3b8] leading-relaxed">
          Your API key is stored locally and used directly — no data passes through PullLens servers.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-3 mt-4">
        {providers.map((p) => (
          <button
            key={p.id}
            onClick={() => onSelect(p.id)}
            className={cn(
              'flex items-center gap-4 p-4 rounded border-2 transition-all text-left w-full active:scale-95',
              selected === p.id
                ? 'border-[#6366f1] bg-[#131b2e]'
                : 'border-[#31394d] bg-[#131b2e] hover:border-[#475569]'
            )}
          >
            <div className="text-2xl shrink-0 p-2 bg-[#0b1326] rounded border border-[#31394d]">
              {PROVIDER_ICONS[p.id] || <Brain size={24} className="text-[#6366f1]" />}
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-1">
                <span className="text-sm font-bold text-[#f8fafc]">{p.name}</span>
                {selected === p.id && <Check size={16} className="text-[#6366f1] shrink-0" />}
              </div>
              <p className="text-xs text-[#94a3b8] leading-tight pr-4">
                {p.description}
              </p>
            </div>
          </button>
        ))}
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
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#f8fafc] mb-2 tracking-tight">
          Enter your {prov.name} API key
        </h2>
        <p className="text-xs text-[#94a3b8] leading-relaxed mb-3">
          Stored securely in Chrome's local storage. Never sent to PullLens servers.
        </p>
        <a
          href={prov.docsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#6366f1] hover:text-[#818dfb] hover:underline"
        >
          <ExternalLink size={12} />
          Get your {prov.name} API key
        </a>
      </div>

      {/* Key input */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-[#f8fafc]">
          API Key
        </label>
        <div className={cn(
          'flex items-center gap-3 border-2 rounded px-4 py-3 transition-colors bg-[#131b2e]',
          keyValid === true
            ? 'border-[#10b981]'
            : keyValid === false
            ? 'border-[#ef4444]'
            : 'border-[#31394d] hover:border-[#475569] focus-within:border-[#6366f1]'
        )}>
          <Key size={16} className="text-[#94a3b8] shrink-0" />
          <input
            type={showKey ? 'text' : 'password'}
            value={apiKey}
            onChange={e => onKeyChange(e.target.value)}
            placeholder={`${prov.name} API key...`}
            className="flex-1 bg-transparent text-sm text-[#f8fafc] outline-none font-mono placeholder-[#475569]"
            autoComplete="off"
          />
          {keyValid === true && <CheckCircle2 size={16} className="text-[#10b981] shrink-0" />}
          {keyValid === false && <XCircle size={16} className="text-[#ef4444] shrink-0" />}
          {validating && <Loader2 size={16} className="animate-spin text-[#94a3b8] shrink-0" />}
          <button onClick={() => setShowKey(!showKey)} className="text-[#94a3b8] hover:text-[#f8fafc] transition-colors shrink-0">
            {showKey ? <EyeOff size={16} /> : <Eye size={16} />}
          </button>
        </div>
        {keyValid === false && (
          <p className="text-xs font-semibold text-[#ef4444] mt-1">
            Invalid key. Please check and try again.
          </p>
        )}
      </div>

      {/* Custom endpoint for custom provider */}
      {provider === 'custom' && (
        <div className="space-y-2">
          <label className="text-xs font-bold text-[#f8fafc]">
            Endpoint URL
          </label>
          <input
            type="text"
            value={customEndpoint ?? ''}
            onChange={e => onEndpointChange(e.target.value)}
            placeholder="http://localhost:11434/v1/chat/completions"
            className="w-full border-2 border-[#31394d] rounded px-4 py-3 text-sm bg-[#131b2e] text-[#f8fafc] outline-none font-mono focus:border-[#6366f1] transition-colors"
          />
        </div>
      )}

      {/* Privacy badge */}
      <div className="flex items-start gap-3 p-4 bg-[#064e3b]/30 border border-[#059669]/30 rounded">
        <Shield size={18} className="text-[#10b981] mt-0.5 shrink-0" />
        <p className="text-[11px] leading-relaxed text-[#10b981]">
          API calls go directly from your browser to {prov.name}. PullLens never sees your code or API key.
        </p>
      </div>
    </div>
  );
}

function ModelStep({
  provider, model, temperature, maxTokens,
  onModelChange, onTemperatureChange, onMaxTokensChange
}: {
  provider: LLMProvider;
  model: string;
  temperature: number;
  maxTokens: number;
  onModelChange: (m: string) => void;
  onTemperatureChange: (t: number) => void;
  onMaxTokensChange: (t: number) => void;
}) {
  const prov = getAllProviders().find(p => p.id === provider)!;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#f8fafc] mb-2 tracking-tight">
          Configure model
        </h2>
        <p className="text-xs text-[#94a3b8] leading-relaxed">
          Choose a model and tune parameters.
        </p>
      </div>

      {/* Model selection */}
      <div className="space-y-3">
        {prov.defaultModels.map(m => (
          <button
            key={m.id}
            onClick={() => onModelChange(m.id)}
            className={cn(
              'w-full flex items-center justify-between p-4 rounded border-2 transition-all text-left active:scale-95',
              model === m.id
                ? 'border-[#6366f1] bg-[#131b2e]'
                : 'border-[#31394d] bg-[#131b2e] hover:border-[#475569]'
            )}
          >
            <div className="flex flex-col gap-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-[#f8fafc]">
                  {m.name}
                </span>
                {m.recommended && (
                  <span className="px-2 py-0.5 rounded text-[9px] font-bold tracking-wider uppercase bg-[#6366f1]/20 text-[#818dfb]">
                    Recommended
                  </span>
                )}
              </div>
              <div className="text-xs font-semibold text-[#94a3b8]">
                {(m.contextWindow / 1000).toFixed(0)}k context
                {m.costPer1kTokens && ` • $${m.costPer1kTokens}/1k tokens`}
              </div>
            </div>
            {model === m.id && <Check size={18} className="text-[#6366f1] shrink-0" />}
          </button>
        ))}
      </div>

      {/* Temperature */}
      <div className="space-y-2 pt-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[#f8fafc]">
            Temperature
          </label>
          <span className="text-xs font-mono bg-[#131b2e] px-2 py-1 rounded text-[#94a3b8]">{temperature}</span>
        </div>
        <input
          type="range"
          min="0"
          max="1"
          step="0.1"
          value={temperature}
          onChange={e => onTemperatureChange(parseFloat(e.target.value))}
          className="w-full accent-[#6366f1]"
        />
        <div className="flex justify-between text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
          <span>Focused (0)</span>
          <span>Creative (1)</span>
        </div>
      </div>
    </div>
  );
}

function PrivacyStep({
  includeDiffs, maxDiffLines, cacheDuration,
  onIncludeDiffsChange, onMaxDiffLinesChange, onCacheDurationChange
}: {
  includeDiffs: boolean;
  maxDiffLines: number;
  cacheDuration: number;
  onIncludeDiffsChange: (v: boolean) => void;
  onMaxDiffLinesChange: (v: number) => void;
  onCacheDurationChange: (v: number) => void;
}) {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-bold text-[#f8fafc] mb-2 tracking-tight">
          Privacy preferences
        </h2>
        <p className="text-xs text-[#94a3b8] leading-relaxed">
          All AI requests go directly to your chosen provider. Configure what's included.
        </p>
      </div>

      {/* Include diffs */}
      <div className="flex items-start gap-3 p-4 bg-[#131b2e] rounded border border-[#31394d]">
        <input
          type="checkbox"
          id="include-diffs"
          checked={includeDiffs}
          onChange={e => onIncludeDiffsChange(e.target.checked)}
          className="mt-1 accent-[#6366f1] w-4 h-4 cursor-pointer"
        />
        <div>
          <label htmlFor="include-diffs" className="text-sm font-bold text-[#f8fafc] cursor-pointer">
            Include file diffs in analysis
          </label>
          <p className="text-xs text-[#94a3b8] mt-1 leading-relaxed">
            Recommended. Sends code diffs to your AI provider for deeper analysis. Disable for highly sensitive codebases.
          </p>
        </div>
      </div>

      {/* Max diff lines */}
      {includeDiffs && (
        <div className="space-y-2 p-4 bg-[#131b2e]/50 rounded border border-[#31394d]/50">
          <div className="flex items-center justify-between">
            <label className="text-xs font-bold text-[#f8fafc]">
              Max diff lines per file
            </label>
            <span className="text-xs font-mono bg-[#0b1326] px-2 py-1 rounded text-[#94a3b8]">{maxDiffLines}</span>
          </div>
          <input
            type="range"
            min="50"
            max="500"
            step="50"
            value={maxDiffLines}
            onChange={e => onMaxDiffLinesChange(parseInt(e.target.value))}
            className="w-full accent-[#6366f1]"
          />
          <div className="flex justify-between text-[10px] font-bold text-[#64748b] uppercase tracking-wider">
            <span>Cheaper (50)</span>
            <span>More context (500)</span>
          </div>
        </div>
      )}

      {/* Cache duration */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <label className="text-xs font-bold text-[#f8fafc]">
            Cache results for
          </label>
          <span className="text-xs font-mono bg-[#131b2e] px-2 py-1 rounded text-[#94a3b8]">{cacheDuration}h</span>
        </div>
        <input
          type="range"
          min="1"
          max="72"
          step="1"
          value={cacheDuration}
          onChange={e => onCacheDurationChange(parseInt(e.target.value))}
          className="w-full accent-[#6366f1]"
        />
        <p className="text-[11px] text-[#64748b] leading-relaxed">
          Re-visiting the same PR within this window uses cached results (no API cost).
        </p>
      </div>

      {/* Final privacy notice */}
      <div className="p-4 bg-[#064e3b]/30 border border-[#059669]/30 rounded flex items-start gap-3 mt-4">
        <Shield size={18} className="text-[#10b981] mt-0.5 shrink-0" />
        <div className="text-[11px] text-[#10b981] leading-relaxed">
          <strong className="font-bold text-[#34d399] uppercase tracking-wider text-[10px] block mb-1">100% Private</strong> 
          No code or PR data is ever sent to PullLens servers. All AI requests go directly from your browser to your chosen AI provider.
        </div>
      </div>
    </div>
  );
}
