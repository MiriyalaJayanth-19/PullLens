import React from 'react';
import { motion } from 'framer-motion';
import {
  AlertTriangle, Clock, ShieldCheck, Activity,
  Sparkles, GitPullRequestDraft, Play
} from 'lucide-react';
import type { AnalysisResult } from '@/types';
import type { GitHubPRInfo } from '@/utils/github-url';
import { formatMinutes } from '@/utils/token-estimator';
import { cn } from '@/components/ui/utils';
import { useAnalysisStore } from '@/store/analysis';

interface ExecutiveSummaryProps {
  result: AnalysisResult;
  prInfo?: GitHubPRInfo;
}

export function ExecutiveSummary({ result, prInfo }: ExecutiveSummaryProps) {
  const { setActiveTab } = useAnalysisStore();

  // Risk colors for the new dark theme
  const riskColor = {
    low: { text: 'text-[#10b981]', bg: 'bg-[#10b981]', label: 'Low', icon: <ShieldCheck size={16} /> },
    medium: { text: 'text-[#f59e0b]', bg: 'bg-[#f59e0b]', label: 'Moderate', icon: <AlertTriangle size={16} /> },
    high: { text: 'text-[#ef4444]', bg: 'bg-[#ef4444]', label: 'High', icon: <AlertTriangle size={16} /> },
    critical: { text: 'text-[#7f1d1d]', bg: 'bg-[#7f1d1d]', label: 'Critical', icon: <AlertTriangle size={16} /> },
  };

  const currentRisk = riskColor[result.riskLevel] || riskColor.low;

  // Complexity calculation
  const complexityLevel = 
    result.complexityScore <= 3 ? 'Low' :
    result.complexityScore <= 6 ? 'Moderate' :
    result.complexityScore <= 8 ? 'High' : 'Extreme';
    
  const complexityTheme =
    result.complexityScore <= 3 ? 'text-[#10b981]' :
    result.complexityScore <= 6 ? 'text-[#f59e0b]' :
    result.complexityScore <= 8 ? 'text-[#ef4444]' : 'text-[#7f1d1d]';
    
  const complexityBg =
    result.complexityScore <= 3 ? 'bg-[#10b981]' :
    result.complexityScore <= 6 ? 'bg-[#f59e0b]' :
    result.complexityScore <= 8 ? 'bg-[#ef4444]' : 'bg-[#7f1d1d]';

  return (
    <div className="flex flex-col h-full bg-[#0b1326] text-[#f8fafc]">
      {/* Subheader */}
      <div className="px-4 py-3 flex items-center gap-2 text-xs font-semibold text-[#94a3b8] border-b border-[#31394d] bg-[#0b1326]">
        <GitPullRequestDraft size={14} className="shrink-0" />
        <span className="truncate tracking-wide">
          PR #{prInfo?.number || '---'} &bull; {prInfo?.owner || 'owner'}/{prInfo?.repo || 'repo'}
        </span>
      </div>

      <div className="p-4 space-y-4 overflow-y-auto pb-8">
        
        {/* Risk & Complexity Grid */}
        <div className="grid grid-cols-2 gap-3">
          {/* Overall Risk Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded bg-[#131b2e] border border-[#31394d] p-3 flex flex-col justify-between shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-[#94a3b8] tracking-widest uppercase">Overall Risk</span>
              <span className={currentRisk.text}>{currentRisk.icon}</span>
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className={cn("text-xl font-bold tracking-tight", currentRisk.text)}>
                  {currentRisk.label}
                </span>
                <span className="text-[10px] text-[#94a3b8] font-medium">Score: {result.riskScore}/100</span>
              </div>
              <div className="h-1 w-full bg-[#0b1326] rounded-full mt-2 overflow-hidden flex border border-[#31394d]/50">
                <div className={cn("h-full rounded-full", currentRisk.bg)} style={{ width: `${result.riskScore}%` }} />
              </div>
            </div>
          </motion.div>

          {/* Complexity Card */}
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="rounded bg-[#131b2e] border border-[#31394d] p-3 flex flex-col justify-between shadow-sm"
          >
            <div className="flex items-center justify-between mb-2">
              <span className="text-[10px] font-bold text-[#94a3b8] tracking-widest uppercase">Complexity</span>
              <Activity size={14} className="text-[#f59e0b]" />
            </div>
            <div>
              <div className="flex items-baseline gap-2">
                <span className={cn("text-xl font-bold tracking-tight", complexityTheme)}>
                  {result.complexityScore}/10
                </span>
                <span className="text-[10px] text-[#94a3b8] font-medium">{complexityLevel}</span>
              </div>
              <div className="h-1 w-full bg-[#0b1326] rounded-full mt-2 overflow-hidden flex border border-[#31394d]/50">
                <div className={cn("h-full rounded-full", complexityBg)} style={{ width: `${(result.complexityScore / 10) * 100}%` }} />
              </div>
            </div>
          </motion.div>
        </div>

        {/* Review Time Row */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="rounded bg-[#131b2e] border border-[#31394d] p-3 flex items-center justify-between shadow-sm"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded bg-[#0b1326] border border-[#31394d] flex items-center justify-center shrink-0 shadow-inner">
              <Clock size={18} className="text-[#94a3b8]" />
            </div>
            <div className="flex flex-col">
              <span className="text-[10px] font-bold text-[#94a3b8] tracking-widest uppercase">Est. Review Time</span>
              <span className="text-[15px] font-bold text-[#f8fafc]">~{formatMinutes(result.estimatedReviewMinutes)}</span>
            </div>
          </div>
          <button 
            onClick={() => setActiveTab('files')}
            className="flex items-center gap-1.5 bg-[#6366f1] hover:bg-[#4f46e5] active:scale-95 text-white px-3 py-1.5 rounded text-xs font-bold transition-all shadow-sm"
          >
            <Play size={12} className="fill-current" />
            Start Review
          </button>
        </motion.div>

        {/* AI Analysis Summary */}
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 }}
          className="rounded bg-[#131b2e] border border-[#31394d] shadow-sm overflow-hidden"
        >
          <div className="flex items-center gap-2 px-4 py-3 border-b border-[#31394d]">
            <Sparkles size={14} className="text-[#818dfb]" />
            <span className="text-sm font-bold text-[#f8fafc] tracking-wide">AI Analysis Summary</span>
          </div>
          
          <div className="p-4 space-y-5">
            {/* Purpose */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-[#94a3b8] tracking-widest uppercase">Purpose</div>
              <p className="text-xs leading-relaxed text-[#f8fafc] font-medium">
                {result.purpose}
              </p>
            </div>

            {/* Business Impact */}
            <div className="space-y-1.5">
              <div className="text-[10px] font-bold text-[#94a3b8] tracking-widest uppercase">Business Impact</div>
              <p className="text-xs leading-relaxed text-[#f8fafc] font-medium">
                {result.businessImpact}
              </p>
            </div>

            {/* Potential Risks (Red Box) */}
            {result.potentialRisks && result.potentialRisks.length > 0 && (
              <div className="rounded bg-[#7f1d1d]/10 border border-[#ef4444]/30 p-3 mt-2">
                <div className="flex items-center gap-1.5 mb-2">
                  <AlertTriangle size={12} className="text-[#ef4444]" />
                  <span className="text-[10px] font-bold text-[#ef4444] tracking-widest uppercase">Potential Risks</span>
                </div>
                <ul className="space-y-1.5">
                  {result.potentialRisks.map((risk, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-[#fca5a5] leading-relaxed font-medium">
                      <span className="text-[#ef4444] mt-0.5 shrink-0">•</span>
                      <span>{risk}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </motion.div>

      </div>
    </div>
  );
}
