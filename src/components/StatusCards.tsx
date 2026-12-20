import { Activity, AlertTriangle, CheckCircle2, Database, Info, Server } from 'lucide-react';
import type { Snapshot } from '../api';
import type { CpuRegression } from '../metrics';

// More offenders than this are summarized as a count instead of listed.
const MAX_OFFENDERS = 3;

const integer = new Intl.NumberFormat('en-US');

function formatPct(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return `${rounded > 0 ? '+' : ''}${rounded}%`;
}

// What one offender's CPU changed by, e.g. "291,573 → 449,005 instructions (+54%)".
function offenderText(regression: CpuRegression): string {
  const change = regression.pctChange === null ? '' : ` (${formatPct(regression.pctChange)})`;
  return `${integer.format(regression.before)} → ${integer.format(regression.after)} instructions${change}`;
}

interface StatusCardsProps {
  latestSnapshot: Snapshot;
  hasRegression: boolean;
  // The functions behind a regression, in the order the card lists them.
  regressions: CpuRegression[];
  // Opens a function's history, as the trend alerts do.
  onSelect: (name: string) => void;
  // False with a single snapshot: there is nothing to compare, so no regression state either.
  hasComparison: boolean;
  functionCount: number;
}

function StatusCards({ latestSnapshot, hasRegression, regressions, onSelect, hasComparison, functionCount }: StatusCardsProps) {
  const regressionStatus = !hasComparison ? 'Not enough snapshots' : hasRegression ? 'Regression Detected' : 'Clear';
  const listed = regressions.slice(0, MAX_OFFENDERS);
  const more = regressions.length - listed.length;
  // Tailwind classes for each state: no comparison, clear, regression.
  const tone = (none: string, clear: string, regression: string) =>
    !hasComparison ? none : regressionStatus === 'Clear' ? clear : regression;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
      <div className="glass-panel p-6 flex flex-col justify-center relative overflow-hidden group hover:border-[#00ff9d] transition-all duration-300">
        <div className="flex items-center gap-3 mb-3 text-[#00ff9d]">
          <Database className="w-5 h-5" />
          <h3 className="font-bold text-xs tracking-widest uppercase">SYS.LATEST_COMMIT</h3>
        </div>
        <p className="text-3xl font-bold text-white tracking-tight mb-1">{latestSnapshot.commit_sha ? latestSnapshot.commit_sha.substring(0, 7) : 'not recorded'}</p>
        <p className="text-[10px] text-[#00ff9d]/50 uppercase mt-1">Most recent code snapshot analyzed.</p>
        <p className="text-xs text-[#00ff9d]/60 mt-2 uppercase">GEN_TIME: {latestSnapshot.generated_at ? new Date(latestSnapshot.generated_at).toLocaleString() : 'not recorded'}</p>
      </div>

      <div className={`glass-panel p-6 flex flex-col relative overflow-hidden group transition-all duration-300 ${tone('border-[#00ff9d]/30', 'border-[#00ff9d]/40 shadow-[0_0_15px_rgba(0,255,157,0.1)]', 'border-[#ff0080] shadow-[0_0_30px_rgba(255,0,128,0.3)] bg-[#ff0080]/5')}`}>
        <div className="flex items-center justify-between gap-3">
          <div className="relative z-10 flex flex-col justify-center">
            <div className={`flex items-center gap-3 mb-3 ${tone('text-[#00ff9d]/70', 'text-[#00ff9d]', 'text-[#ff0080]')}`}>
              <Activity className="w-5 h-5" />
              <h3 className="font-bold text-xs tracking-widest uppercase">SYS.REGRESSION_STATE</h3>
            </div>
            <p className={`text-xl font-bold tracking-widest uppercase mb-1 ${tone('text-[#00ff9d]/70', 'text-[#00ff9d]', 'text-[#ff0080] animate-pulse')}`}>
              {regressionStatus}
            </p>
            <p className={`text-[10px] uppercase mt-1 ${tone('text-[#00ff9d]/50', 'text-[#00ff9d]/50', 'text-[#ff0080]/60')}`}>
              {hasComparison ? 'Monitors resource usage spikes >10%. Only CPU is checked and the 10% is fixed.' : 'Needs two snapshots to compare for CPU spikes >10%.'}
            </p>
          </div>
          <div className="relative z-10 shrink-0">
            {!hasComparison ? (
              <Info className="w-12 h-12 text-[#00ff9d]/30" />
            ) : regressionStatus === 'Clear' ? (
              <CheckCircle2 className="w-12 h-12 text-[#00ff9d]/40" />
            ) : (
              <AlertTriangle className="w-12 h-12 text-[#ff0080]/70" />
            )}
          </div>
        </div>
        {hasComparison && listed.length > 0 && (
          <div className="relative z-10 mt-3 border-t border-[#ff0080]/30 pt-3">
            <ul className="space-y-2" aria-label="Functions with a CPU regression">
              {listed.map(regression => (
                <li key={regression.name} className="text-xs text-white leading-relaxed">
                  <button
                    type="button"
                    onClick={() => onSelect(regression.name)}
                    aria-label={`Show history of ${regression.name}`}
                    className="text-[#ff0080] font-bold hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00ff9d]"
                  >
                    {regression.name}
                  </button>{' '}
                  {offenderText(regression)}
                </li>
              ))}
            </ul>
            {more > 0 && (
              <p className="text-[10px] text-[#ff0080]/80 uppercase mt-2">and {more} more {more === 1 ? 'function' : 'functions'}</p>
            )}
          </div>
        )}
      </div>

      <div className="glass-panel p-6 flex flex-col justify-center relative overflow-hidden group hover:border-[#00ff9d] transition-all duration-300">
        <div className="flex items-center gap-3 mb-3 text-[#00ff9d]">
          <Server className="w-5 h-5" />
          <h3 className="font-bold text-xs tracking-widest uppercase">SYS.TRACKED_FNS</h3>
        </div>
        <p className="text-3xl font-bold text-white tracking-tight mb-1">{functionCount} <span className="text-sm text-[#00ff9d] uppercase tracking-widest">Active</span></p>
        <p className="text-[10px] text-[#00ff9d]/50 uppercase mt-1">Smart contract functions currently profiled.</p>
      </div>
    </div>
  );
}

export default StatusCards;
