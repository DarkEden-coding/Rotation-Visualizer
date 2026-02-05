import { Plus, X } from 'lucide-react';
import { FunctionItem } from '../App';

interface FunctionManagerProps {
  functions: FunctionItem[];
  setFunctions: (functions: FunctionItem[]) => void;
}

const COLORS = [
  '#ff6b6b', '#4ecdc4', '#45b7d1', '#96ceb4', '#ffeaa7',
  '#dfe6e9', '#fab1a0', '#a29bfe', '#fd79a8', '#fdcb6e'
];

export const FunctionManager = ({ functions, setFunctions }: FunctionManagerProps) => {
  const addFunction = () => {
    const newId = String(Math.max(0, ...functions.map(f => parseInt(f.id) || 0)) + 1);
    const newColor = COLORS[functions.length % COLORS.length];
    setFunctions([...functions, { id: newId, expression: 'x', color: newColor }]);
  };

  const removeFunction = (id: string) => {
    if (functions.length > 2) {
      setFunctions(functions.filter(f => f.id !== id));
    }
  };

  const updateFunction = (id: string, expression: string) => {
    setFunctions(functions.map(f => 
      f.id === id ? { ...f, expression } : f
    ));
  };

  const updateColor = (id: string, color: string) => {
    setFunctions(functions.map(f => 
      f.id === id ? { ...f, color } : f
    ));
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <label className="text-xs font-bold uppercase tracking-wider" style={{ color: 'var(--text-tertiary)' }}>
          Functions
        </label>
        <button
          onClick={addFunction}
          className="p-1.5 rounded-lg transition-all hover:scale-110"
          style={{ backgroundColor: 'var(--accent)', color: 'white' }}
          title="Add function"
        >
          <Plus className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="space-y-2">
        {functions.map((fn, index) => (
          <div key={fn.id} className="flex items-center gap-2">
            <input
              type="color"
              value={fn.color}
              onChange={(e) => updateColor(fn.id, e.target.value)}
              className="w-8 h-8 rounded-lg cursor-pointer border-2"
              style={{ borderColor: 'var(--border)' }}
              title="Function color"
            />
            <div className="flex-1 relative group">
              <input
                type="text"
                value={fn.expression}
                onChange={(e) => updateFunction(fn.id, e.target.value)}
                className="w-full px-3 py-2 rounded-lg focus:ring-2 focus:outline-none font-mono text-xs transition-all duration-200"
                style={{ 
                  backgroundColor: 'var(--bg-main)', 
                  border: '1px solid var(--border)',
                  color: 'var(--text-primary)'
                }}
                onFocus={(e) => e.target.style.borderColor = 'var(--accent)'}
                onBlur={(e) => e.target.style.borderColor = 'var(--border)'}
                placeholder={`f${index + 1}(x)`}
              />
            </div>
            {functions.length > 2 && (
              <button
                onClick={() => removeFunction(fn.id)}
                className="p-1.5 rounded-lg transition-all hover:scale-110"
                style={{ backgroundColor: '#e74c3c', color: 'white' }}
                title="Remove function"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}
      </div>

      {functions.length < 2 && (
        <p className="text-[10px] px-2 py-1 rounded-lg" style={{ color: '#e74c3c', backgroundColor: 'rgba(231, 76, 60, 0.1)' }}>
          At least 2 functions required
        </p>
      )}
    </div>
  );
};
