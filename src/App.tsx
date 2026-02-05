import { useState, useMemo, useEffect, useCallback } from 'react';
import { Sidebar } from './components/Sidebar';
import { Plot3D } from './components/Plot3D';
import { Plot2D, ViewRegion } from './components/Plot2D';
import { generatePoints, floodFillRegionHighRes, parseLineEquation, Point } from './lib/math-utils';

export interface FunctionItem {
  id: string;
  expression: string;
  color: string;
}

export function App() {
  // Mode selection
  const [mode, setMode] = useState<'simple' | 'advanced'>('simple');
  
  // Simple mode state
  const [fn, setFn] = useState('0.5 * sin(2*x) + 2');
  const [axis, setAxis] = useState<'x' | 'y'>('x');
  const [axisOffset, setAxisOffset] = useState(0);
  
  // Advanced mode state
  const [functions, setFunctions] = useState<FunctionItem[]>([
    { id: '1', expression: 'sqrt(x)', color: '#ff6b6b' },
    { id: '2', expression: 'x', color: '#4ecdc4' },
    { id: '3', expression: '0', color: '#45b7d1' }
  ]);
  const [customAxis, setCustomAxis] = useState('y = 0');
  
  // Manual region selection state
  const [lastClickPoint, setLastClickPoint] = useState<Point | null>(null);
  const [floodFilledRegion, setFloodFilledRegion] = useState<Point[]>([]);
  const [selectionError, setSelectionError] = useState<string | null>(null);
  const [advancedViewRegion, setAdvancedViewRegion] = useState<ViewRegion | null>(null);
  
  // Shared state
  const [min, setMin] = useState(0);
  const [max, setMax] = useState(6.28);
  
  // Update domain when switching to advanced mode for better defaults
  useEffect(() => {
    if (mode === 'advanced' && max > 2) {
      setMax(1);
      setMin(0);
    } else if (mode === 'simple' && max < 2) {
      setMax(6.28);
      setMin(0);
    }
  }, [mode]);
  const [wireframe, setWireframe] = useState(false);
  const [viewMode, setViewMode] = useState<'2d' | '3d' | 'split'>('split');

  // Points for simple mode
  const points = useMemo(() => {
    if (mode === 'simple') {
      return generatePoints(fn, min, max, 100);
    }
    return [];
  }, [mode, fn, min, max]);

  // Points for advanced mode (multiple functions)
  const functionPoints = useMemo(() => {
    if (mode === 'advanced') {
      return functions.map(f => ({
        id: f.id,
        color: f.color,
        expression: f.expression,
        points: generatePoints(f.expression, min, max, 100)
      }));
    }
    return [];
  }, [mode, functions, min, max]);

  // Reset selection when functions or domain change
  useEffect(() => {
    setFloodFilledRegion([]);
    setSelectionError(null);
    setLastClickPoint(null);
  }, [functions, min, max]);

  const [xDomain, yRange] = useMemo(() => {
    let xDom: [number, number];
    let yRan: [number, number];

    if (mode === 'simple') {
      const minX = Math.min(min, axis === 'y' ? axisOffset : min);
      const maxX = Math.max(max, axis === 'y' ? axisOffset : max);
      xDom = [minX, maxX];

      if (points.length === 0) {
        yRan = [-5, 5];
      } else {
        const ys = points.map(p => p.y);
        const minY = Math.min(...ys, axis === 'x' ? axisOffset : 0, 0);
        const maxY = Math.max(...ys, axis === 'x' ? axisOffset : 0, 0);
        const margin = Math.max((maxY - minY) * 0.2, 1);
        yRan = [minY - margin, maxY + margin];
      }
    } else {
      xDom = [min, max];
      const allYs: number[] = [];
      functionPoints.forEach(fp => {
        allYs.push(...fp.points.map(p => p.y));
      });
      
      let minY, maxY;
      if (allYs.length === 0) {
        minY = -5;
        maxY = 5;
      } else {
        minY = Math.min(...allYs);
        maxY = Math.max(...allYs);
      }
      const margin = Math.max((maxY - minY) * 0.2, 1);
      yRan = [minY - margin, maxY + margin];

      // Equalize axes for advanced mode to ensure square plot
      const xSpan = xDom[1] - xDom[0];
      const ySpan = yRan[1] - yRan[0];
      const maxSpan = Math.max(xSpan, ySpan);

      const xMid = (xDom[0] + xDom[1]) / 2;
      const yMid = (yRan[0] + yRan[1]) / 2;

      xDom = [xMid - maxSpan / 2, xMid + maxSpan / 2];
      yRan = [yMid - maxSpan / 2, yMid + maxSpan / 2];
    }

    return [xDom, yRan] as [[number, number], [number, number]];
  }, [mode, min, max, axis, axisOffset, points, functionPoints]);

  useEffect(() => {
    if (mode !== 'advanced') {
      setAdvancedViewRegion(null);
      return;
    }

    setAdvancedViewRegion({ domain: xDomain, range: yRange });
  }, [mode, xDomain, yRange]);

  const handleAdvancedViewRegionChange = useCallback((region: ViewRegion) => {
    const domainSpan = region.domain[1] - region.domain[0];
    const rangeSpan = region.range[1] - region.range[0];
    const span = Math.max(domainSpan, rangeSpan, 0.05);
    const xMid = (region.domain[0] + region.domain[1]) / 2;
    const yMid = (region.range[0] + region.range[1]) / 2;

    setAdvancedViewRegion({
      domain: [xMid - span / 2, xMid + span / 2],
      range: [yMid - span / 2, yMid + span / 2]
    });
  }, []);

  // Handle point click for region selection using flood fill
  const handleRegionSelect = useCallback((point: Point) => {
    if (mode !== 'advanced' || functions.length < 2) return;

    setLastClickPoint(point);
    const expressions = functions.map(f => f.expression);
    const currentRegion = advancedViewRegion ?? { domain: xDomain, range: yRange };
    const region = floodFillRegionHighRes(
      point,
      expressions,
      currentRegion.domain,
      currentRegion.range
    );

    if (region.length === 0) {
      setSelectionError('No valid region found at this point');
      setFloodFilledRegion([]);
    } else {
      setSelectionError(null);
      setFloodFilledRegion(region);
    }
  }, [mode, functions, xDomain, yRange]);

  // The active enclosed region (flood fill result)
  const enclosedRegion = useMemo(() => {
    if (mode !== 'advanced') return [];
    return floodFilledRegion;
  }, [mode, floodFilledRegion]);

  // Parsed custom axis for advanced mode
  const parsedCustomAxis = useMemo(() => {
    if (mode === 'advanced') {
      return parseLineEquation(customAxis);
    }
    return null;
  }, [mode, customAxis]);

  return (
    <div className="flex h-screen overflow-hidden font-sans transition-all duration-300 p-6 gap-6" style={{ backgroundColor: 'var(--bg-main)', color: 'var(--text-primary)' }}>
      <Sidebar
        mode={mode}
        setMode={setMode}
        fn={fn}
        setFn={setFn}
        axis={axis}
        setAxis={setAxis}
        axisOffset={axisOffset}
        setAxisOffset={setAxisOffset}
        min={min}
        setMin={setMin}
        max={max}
        setMax={setMax}
        wireframe={wireframe}
        setWireframe={setWireframe}
        viewMode={viewMode}
        setViewMode={setViewMode}
        functions={functions}
        setFunctions={setFunctions}
        customAxis={customAxis}
        setCustomAxis={setCustomAxis}
      />

      <main className="flex-1 flex flex-col gap-6 relative" style={{ overflow: 'visible' }}>
        <div className="flex-1 flex gap-6 min-h-0 relative">
          {/* 3D Visualizer Section */}
          {(viewMode === '3d' || viewMode === 'split') && (
            <div className={`${viewMode === 'split' ? 'flex-[1.5]' : 'flex-1'} panel-surface-view relative rounded-3xl transition-all duration-500 group`} style={{ overflow: 'hidden' }}>
               <Plot3D
                 mode={mode}
                 points={points}
                 axis={axis}
                 axisOffset={axisOffset}
                 wireframe={wireframe}
                 enclosedRegion={enclosedRegion}
                 customAxis={parsedCustomAxis}
                 functionPoints={functionPoints}
               />
            </div>
          )}

          {/* 2D Profile Section */}
          {(viewMode === '2d' || viewMode === 'split') && (
            <div className="flex-1 min-w-[340px] panel-surface-view rounded-3xl transition-all duration-500" style={{ overflow: 'hidden' }}>
              <Plot2D
                mode={mode}
                points={points}
                domain={mode === 'advanced' && advancedViewRegion ? advancedViewRegion.domain : xDomain}
                range={mode === 'advanced' && advancedViewRegion ? advancedViewRegion.range : yRange}
                axisOffset={axisOffset}
                axis={axis}
                functionPoints={functionPoints}
                enclosedRegion={enclosedRegion}
                customAxis={parsedCustomAxis}
                onPointClick={handleRegionSelect}
                onViewRegionChange={handleAdvancedViewRegionChange}
                selectionError={selectionError}
                lastClickPoint={lastClickPoint}
              />
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
