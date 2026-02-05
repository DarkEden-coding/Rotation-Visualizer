import { Settings2, RefreshCw, Box, MoveHorizontal, Layers, Layout, Zap } from 'lucide-react';
import { FunctionItem } from '../App';
import { FunctionManager } from './FunctionManager';

interface SidebarProps {
  mode: 'simple' | 'advanced';
  setMode: (mode: 'simple' | 'advanced') => void;
  fn: string;
  setFn: (fn: string) => void;
  axis: 'x' | 'y';
  setAxis: (axis: 'x' | 'y') => void;
  axisOffset: number;
  setAxisOffset: (offset: number) => void;
  min: number;
  setMin: (min: number) => void;
  max: number;
  setMax: (max: number) => void;
  wireframe: boolean;
  setWireframe: (wf: boolean) => void;
  viewMode: '2d' | '3d' | 'split';
  setViewMode: (mode: '2d' | '3d' | 'split') => void;
  functions: FunctionItem[];
  setFunctions: (functions: FunctionItem[]) => void;
  customAxis: string;
  setCustomAxis: (axis: string) => void;
}

export const Sidebar = ({
  mode,
  setMode,
  fn,
  setFn,
  axis,
  setAxis,
  axisOffset,
  setAxisOffset,
  min,
  setMin,
  max,
  setMax,
  wireframe,
  setWireframe,
  viewMode,
  setViewMode,
  functions,
  setFunctions,
  customAxis,
  setCustomAxis
}: SidebarProps) => {
  return (
    <div className="w-80 h-full panel-surface-sidebar rounded-3xl p-6 flex flex-col gap-8 overflow-y-auto z-20 transition-all duration-300">
      <div className="flex items-center gap-3">
        <div className="p-2.5 rounded-xl shadow-md-elevated" style={{ backgroundColor: 'var(--accent)' }}>
          <Box className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-xl font-bold tracking-tight" style={{ color: 'var(--text-primary)' }}>Revolver UI</h1>
      </div>

      <div className="space-y-7">
        {/* Mode Toggle */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--text-tertiary)' }}>
            <Zap className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
            Mode
          </label>
          <div className="flex p-1 gap-1 rounded-xl" style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border)' }}>
            <button
              onClick={() => setMode('simple')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all`}
              style={mode === 'simple' 
                ? { backgroundColor: 'var(--accent)', color: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }
                : { color: 'var(--text-tertiary)' }
              }
              onMouseEnter={(e) => {
                if (mode !== 'simple') e.currentTarget.style.color = 'var(--text-secondary)';
              }}
              onMouseLeave={(e) => {
                if (mode !== 'simple') e.currentTarget.style.color = 'var(--text-tertiary)';
              }}
            >
              SIMPLE
            </button>
            <button
              onClick={() => setMode('advanced')}
              className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all`}
              style={mode === 'advanced' 
                ? { backgroundColor: 'var(--accent)', color: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }
                : { color: 'var(--text-tertiary)' }
              }
              onMouseEnter={(e) => {
                if (mode !== 'advanced') e.currentTarget.style.color = 'var(--text-secondary)';
              }}
              onMouseLeave={(e) => {
                if (mode !== 'advanced') e.currentTarget.style.color = 'var(--text-tertiary)';
              }}
            >
              ADVANCED
            </button>
          </div>
        </div>

        {/* Simple Mode: Single Function Input */}
        {mode === 'simple' && (
          <div className="space-y-2.5">
            <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--text-tertiary)' }}>
              <Settings2 className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
              Function f(x)
            </label>
            <div className="relative group">
              <input
                type="text"
                value={fn}
                onChange={(e) => setFn(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl focus:ring-2 focus:outline-none font-mono text-sm transition-all duration-200"
                style={{ 
                  backgroundColor: 'var(--bg-main)', 
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                placeholder="e.g. sin(x) + 2"
              />
            </div>
          </div>
        )}

        {/* Advanced Mode: Multiple Functions */}
        {mode === 'advanced' && (
          <FunctionManager functions={functions} setFunctions={setFunctions} />
        )}

        {/* Range Controls */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--text-tertiary)' }}>
            <MoveHorizontal className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
            Domain
          </label>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold ml-1" style={{ color: 'var(--text-tertiary)' }}>Min</span>
              <input
                type="number"
                value={min}
                onChange={(e) => setMin(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm focus:ring-2 focus:outline-none transition-all"
                style={{ 
                  backgroundColor: 'var(--bg-main)', 
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
            <div className="space-y-1.5">
              <span className="text-[10px] uppercase font-bold ml-1" style={{ color: 'var(--text-tertiary)' }}>Max</span>
              <input
                type="number"
                value={max}
                onChange={(e) => setMax(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-lg text-sm focus:ring-2 focus:outline-none transition-all"
                style={{ 
                  backgroundColor: 'var(--bg-main)', 
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
              />
            </div>
          </div>
        </div>

        {/* View Mode Selection */}
        <div className="space-y-3">
          <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--text-tertiary)' }}>
            <Layout className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
            View Mode
          </label>
          <div className="flex p-1 gap-1 rounded-xl" style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border)' }}>
            {(['2d', '3d', 'split'] as const).map((mode) => (
              <button
                key={mode}
                onClick={() => setViewMode(mode)}
                className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all`}
                style={viewMode === mode 
                  ? { backgroundColor: 'var(--accent)', color: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }
                  : { color: 'var(--text-tertiary)' }
                }
                onMouseEnter={(e) => {
                  if (viewMode !== mode) e.currentTarget.style.color = 'var(--text-secondary)';
                }}
                onMouseLeave={(e) => {
                  if (viewMode !== mode) e.currentTarget.style.color = 'var(--text-tertiary)';
                }}
              >
                {mode.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        {/* Axis Selection */}
        <div className="space-y-5 pt-6" style={{ borderTop: '1px solid var(--border)' }}>
          <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2" style={{ color: 'var(--text-tertiary)' }}>
            <RefreshCw className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
            Rotation Axis
          </label>
          
          {mode === 'simple' ? (
            <>
              <div className="flex p-1 gap-1 rounded-xl" style={{ backgroundColor: 'var(--bg-main)', border: '1px solid var(--border)' }}>
                <button
                  onClick={() => setAxis('x')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all`}
                  style={axis === 'x' 
                    ? { backgroundColor: 'var(--accent)', color: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }
                    : { color: 'var(--text-tertiary)' }
                  }
                  onMouseEnter={(e) => {
                    if (axis !== 'x') e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                  onMouseLeave={(e) => {
                    if (axis !== 'x') e.currentTarget.style.color = 'var(--text-tertiary)';
                  }}
                >
                  Around X
                </button>
                <button
                  onClick={() => setAxis('y')}
                  className={`flex-1 py-1.5 text-[11px] font-bold rounded-lg transition-all`}
                  style={axis === 'y' 
                    ? { backgroundColor: 'var(--accent)', color: 'white', boxShadow: '0 2px 4px rgba(0,0,0,0.3)' }
                    : { color: 'var(--text-tertiary)' }
                  }
                  onMouseEnter={(e) => {
                    if (axis !== 'y') e.currentTarget.style.color = 'var(--text-secondary)';
                  }}
                  onMouseLeave={(e) => {
                    if (axis !== 'y') e.currentTarget.style.color = 'var(--text-tertiary)';
                  }}
                >
                  Around Y
                </button>
              </div>
              
              <div className="space-y-3">
                <div className="flex justify-between items-center px-1">
                  <span className="text-[10px] uppercase font-bold" style={{ color: 'var(--text-tertiary)' }}>Offset ({axis === 'x' ? 'y' : 'x'} = k)</span>
                  <span className="text-xs font-mono font-bold" style={{ color: 'var(--text-secondary)' }}>{axisOffset.toFixed(1)}</span>
                </div>
                <input
                  type="range"
                  min="-5"
                  max="5"
                  step="0.1"
                  value={axisOffset}
                  onChange={(e) => setAxisOffset(Number(e.target.value))}
                  className="w-full h-1.5 rounded-lg appearance-none cursor-pointer"
                  style={{ 
                    backgroundColor: '#5a5a5a',
                    accentColor: 'var(--accent)'
                  }}
                />
              </div>
            </>
          ) : (
            <div className="space-y-2.5">
              <span className="text-[10px] uppercase font-bold ml-1" style={{ color: 'var(--text-tertiary)' }}>
                Custom Line (e.g. y = 2*x + 1 or x = 3)
              </span>
              <input
                type="text"
                value={customAxis}
                onChange={(e) => setCustomAxis(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl focus:ring-2 focus:outline-none font-mono text-sm transition-all duration-200"
                style={{ 
                  backgroundColor: 'var(--bg-main)', 
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                placeholder="y = 0 or x = 0"
              />
            </div>
          )}
        </div>

        {/* Visualization Toggles */}
        <div className="pt-6 space-y-4" style={{ borderTop: '1px solid var(--border)' }}>
          <button 
            className="flex items-center justify-between group cursor-pointer w-full text-left" 
            onClick={() => setWireframe(!wireframe)}
            aria-pressed={wireframe}
          >
            <label className="text-xs font-bold uppercase tracking-wider flex items-center gap-2 cursor-pointer select-none" style={{ color: 'var(--text-tertiary)' }}>
              <Layers className="w-3.5 h-3.5" style={{ color: 'var(--text-secondary)' }} />
              Wireframe
            </label>
            <div className={`w-10 h-5 rounded-full transition-all duration-200 relative`} style={{ backgroundColor: wireframe ? 'var(--accent)' : '#5a5a5a' }}>
              <div className={`absolute top-1 w-3 h-3 rounded-full bg-white transition-all duration-200 ${wireframe ? 'left-6' : 'left-1'}`} />
            </div>
          </button>
        </div>
      </div>
    </div>
  );
};
