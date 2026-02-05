import React, { useMemo, useCallback, useRef } from 'react';
import { Point, ParsedLine } from '../lib/math-utils';

export interface ViewRegion {
  domain: [number, number];
  range: [number, number];
}

interface FunctionPoints {
  id: string;
  color: string;
  expression: string;
  points: Point[];
}

interface Plot2DProps {
  mode: 'simple' | 'advanced';
  points: Point[];
  domain: [number, number];
  range: [number, number];
  axisOffset: number;
  axis: 'x' | 'y';
  functionPoints?: FunctionPoints[];
  enclosedRegion?: Point[];
  customAxis?: ParsedLine | null;
  onPointClick?: (point: Point) => void;
  selectionError?: string | null;
  lastClickPoint?: Point | null;
  onViewRegionChange?: (region: ViewRegion) => void;
}

export const Plot2D = ({
  mode,
  points,
  domain,
  range,
  axisOffset,
  axis,
  functionPoints = [],
  enclosedRegion = [],
  customAxis,
  onPointClick,
  selectionError,
  lastClickPoint,
  onViewRegionChange
}: Plot2DProps) => {
  const width = 400;
  const height = 400;
  const padding = 50;
  const svgRef = useRef<SVGSVGElement>(null);
  const dragState = useRef<{
    startDomain: [number, number];
    startRange: [number, number];
    startGraphPoint: Point;
  } | null>(null);

  const gridColor = '#5a5a5a';
  const textColor = '#888888';
  const axisColor = '#6a6a6a';

  const xScale = (val: number) => 
    padding + ((val - domain[0]) / (domain[1] - domain[0])) * (width - 2 * padding);
  
  const yScale = (val: number) => 
    height - (padding + ((val - range[0]) / (range[1] - range[0])) * (height - 2 * padding));

  // Inverse scales for converting screen coordinates to graph coordinates
  const xInverseScale = (screenX: number) =>
    domain[0] + ((screenX - padding) / (width - 2 * padding)) * (domain[1] - domain[0]);
  
  const yInverseScale = (screenY: number) =>
    range[0] + ((height - screenY - padding) / (height - 2 * padding)) * (range[1] - range[0]);

  const clampSpan = useCallback((span: number) => {
    const minSpan = 0.05;
    const maxSpan = 100;
    return Math.min(Math.max(span, minSpan), maxSpan);
  }, []);

  const applyViewRegionChange = useCallback((newDomain: [number, number], newRange: [number, number]) => {
    if (mode !== 'advanced' || !onViewRegionChange) return;
    onViewRegionChange({ domain: newDomain, range: newRange });
  }, [mode, onViewRegionChange]);

  const screenToGraphX = useCallback((screenX: number, domainRange: [number, number]) =>
    domainRange[0] + ((screenX - padding) / (width - 2 * padding)) * (domainRange[1] - domainRange[0]),
  [padding, width]);

  const screenToGraphY = useCallback((screenY: number, rangeRange: [number, number]) =>
    rangeRange[0] + ((height - screenY - padding) / (height - 2 * padding)) * (rangeRange[1] - rangeRange[0]),
  [height, padding]);

  const getSvgPoint = useCallback((clientX: number, clientY: number) => {
    if (!svgRef.current) return null;
    const rect = svgRef.current.getBoundingClientRect();
    const scale = Math.min(rect.width / width, rect.height / height);
    const offsetX = (rect.width - width * scale) / 2;
    const offsetY = (rect.height - height * scale) / 2;
    const svgX = (clientX - rect.left - offsetX) / scale;
    const svgY = (clientY - rect.top - offsetY) / scale;
    return { svgX, svgY };
  }, [width, height]);

  const handleWheel = useCallback((event: React.WheelEvent<SVGSVGElement>) => {
    if (mode !== 'advanced' || !onViewRegionChange || !svgRef.current) return;
    event.preventDefault();
    const svgPoint = getSvgPoint(event.clientX, event.clientY);
    if (!svgPoint) return;
    const { svgX, svgY } = svgPoint;

    const domainSpan = domain[1] - domain[0];
    const rangeSpan = range[1] - range[0];
    if (domainSpan <= 0 || rangeSpan <= 0) return;

    const anchorX = screenToGraphX(svgX, domain);
    const anchorY = screenToGraphY(svgY, range);
    const zoomFactor = event.deltaY < 0 ? 0.85 : 1.15;
    const currentSpan = Math.max(domainSpan, rangeSpan);
    const proposedSpan = clampSpan(currentSpan * zoomFactor);

    const clampRatio = (value: number) => Math.min(1, Math.max(0, value));
    const xRatio = clampRatio((anchorX - domain[0]) / domainSpan);
    const yRatio = clampRatio((anchorY - range[0]) / rangeSpan);

    const newDomain: [number, number] = [
      anchorX - xRatio * proposedSpan,
      anchorX + (1 - xRatio) * proposedSpan
    ];
    const newRange: [number, number] = [
      anchorY - yRatio * proposedSpan,
      anchorY + (1 - yRatio) * proposedSpan
    ];

    applyViewRegionChange(newDomain, newRange);
  }, [mode, onViewRegionChange, domain, range, clampSpan, applyViewRegionChange, screenToGraphX, screenToGraphY]);

  const clearDrag = useCallback(() => {
    dragState.current = null;
  }, []);

  const handleMouseDown = useCallback((event: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'advanced' || !onViewRegionChange || event.button !== 0 || !svgRef.current) return;
    event.preventDefault();
    const svgPoint = getSvgPoint(event.clientX, event.clientY);
    if (!svgPoint) return;
    const { svgX, svgY } = svgPoint;

    const startDomain: [number, number] = [domain[0], domain[1]];
    const startRange: [number, number] = [range[0], range[1]];
    const startGraphPoint: Point = {
      x: screenToGraphX(svgX, startDomain),
      y: screenToGraphY(svgY, startRange)
    };

    dragState.current = { startDomain, startRange, startGraphPoint };
  }, [mode, onViewRegionChange, domain, range, screenToGraphX, screenToGraphY]);

  const handleMouseMove = useCallback((event: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'advanced' || !onViewRegionChange || !dragState.current) return;
    event.preventDefault();
    if (!svgRef.current) return;
    const svgPoint = getSvgPoint(event.clientX, event.clientY);
    if (!svgPoint) return;
    const { svgX, svgY } = svgPoint;

    const { startDomain, startRange, startGraphPoint } = dragState.current;
    const graphX = screenToGraphX(svgX, startDomain);
    const graphY = screenToGraphY(svgY, startRange);
    const deltaX = startGraphPoint.x - graphX;
    const deltaY = startGraphPoint.y - graphY;

    const newDomain: [number, number] = [
      startDomain[0] + deltaX,
      startDomain[1] + deltaX
    ];
    const newRange: [number, number] = [
      startRange[0] + deltaY,
      startRange[1] + deltaY
    ];

    applyViewRegionChange(newDomain, newRange);
  }, [mode, onViewRegionChange, applyViewRegionChange, screenToGraphX, screenToGraphY]);

  const handleMouseUp = useCallback(() => {
    if (mode !== 'advanced') return;
    clearDrag();
  }, [mode, clearDrag]);

  const handleMouseLeave = useCallback(() => {
    if (mode !== 'advanced') return;
    clearDrag();
  }, [mode, clearDrag]);

  // Handle SVG click for region selection
  const handleSvgClick = useCallback((e: React.MouseEvent<SVGSVGElement>) => {
    if (mode !== 'advanced' || !onPointClick || !svgRef.current) return;
    const svgPoint = getSvgPoint(e.clientX, e.clientY);
    if (!svgPoint) return;
    const { svgX, svgY } = svgPoint;

    const graphX = screenToGraphX(svgX, domain);
    const graphY = screenToGraphY(svgY, range);

    onPointClick({ x: graphX, y: graphY });
  }, [mode, onPointClick, domain, range, getSvgPoint]);

  const pathData = useMemo(() => {
    if (mode === 'simple' && points.length < 2) return '';
    if (mode === 'simple') {
      return points.reduce((acc, p, i) => {
        const x = xScale(p.x);
        const y = yScale(p.y);
        if (Number.isNaN(x) || Number.isNaN(y)) return acc;
        return acc + (i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
      }, '');
    }
    return '';
  }, [mode, points, domain, range]);

  const functionPaths = useMemo(() => {
    if (mode === 'advanced') {
      return functionPoints.map(fp => ({
        id: fp.id,
        color: fp.color,
        path: fp.points.reduce((acc, p, i) => {
          const x = xScale(p.x);
          const y = yScale(p.y);
          if (Number.isNaN(x) || Number.isNaN(y)) return acc;
          return acc + (i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
        }, '')
      }));
    }
    return [];
  }, [mode, functionPoints, domain, range]);

  const enclosedRegionPath = useMemo(() => {
    if (mode === 'advanced' && enclosedRegion.length > 2) {
      return enclosedRegion.reduce((acc, p, i) => {
        const x = xScale(p.x);
        const y = yScale(p.y);
        if (Number.isNaN(x) || Number.isNaN(y)) return acc;
        return acc + (i === 0 ? `M ${x} ${y}` : ` L ${x} ${y}`);
      }, '') + ' Z';
    }
    return '';
  }, [mode, enclosedRegion, domain, range]);

  const xAxisY = yScale(0);
  const yAxisX = xScale(0);
  
  const customAxisPos = axis === 'x' ? yScale(axisOffset) : xScale(axisOffset);

  const customAxisLine = useMemo(() => {
    if (mode === 'advanced' && customAxis) {
      if (customAxis.type === 'vertical') {
        const x = xScale(customAxis.x ?? 0);
        return { type: 'vertical' as const, x, y1: padding, y2: height - padding };
      } else {
        const m = customAxis.m ?? 0;
        const b = customAxis.b ?? 0;
        const x1 = domain[0];
        const x2 = domain[1];
        const y1 = m * x1 + b;
        const y2 = m * x2 + b;
        return {
          type: 'slope' as const,
          x1: xScale(x1),
          y1: yScale(y1),
          x2: xScale(x2),
          y2: yScale(y2)
        };
      }
    }
    return null;
  }, [mode, customAxis, domain, range]);

  const gridLines = useMemo(() => {
    return Array.from({ length: 6 }).map((_, i) => {
      const xVal = domain[0] + (i * (domain[1] - domain[0])) / 5;
      const yVal = range[0] + (i * (range[1] - range[0])) / 5;
      return { xVal, yVal, sx: xScale(xVal), sy: yScale(yVal) };
    });
  }, [domain, range]);

  return (
    <div className="w-full h-full relative transition-all duration-300" style={{ backgroundColor: '#2a2a2a' }}>
        <svg 
          ref={svgRef}
          viewBox={`0 0 ${width} ${height}`} 
          className="w-full h-full"
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={handleMouseLeave}
          onClick={handleSvgClick}
          style={{ cursor: mode === 'advanced' ? 'crosshair' : 'default' }}
        >
        <defs>
          <linearGradient id="lineGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ff8c1a" />
            <stop offset="100%" stopColor="#ff7b00" />
          </linearGradient>
          <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
            <feGaussianBlur stdDeviation="2" result="blur" />
            <feComposite in="SourceGraphic" in2="blur" operator="over" />
          </filter>
          <clipPath id="plotClip">
            <rect x={padding} y={padding} width={width - 2 * padding} height={height - 2 * padding} />
          </clipPath>
        </defs>

        {/* Grid lines */}
        {gridLines.map((line) => (
          <React.Fragment key={`${line.xVal}-${line.yVal}`}>
            <line x1={line.sx} y1={padding} x2={line.sx} y2={height - padding} stroke={gridColor} strokeWidth="1" />
            <line x1={padding} y1={line.sy} x2={width - padding} y2={line.sy} stroke={gridColor} strokeWidth="1" />
            <text x={line.sx} y={height - padding + 20} fontSize="9" fill={textColor} textAnchor="middle" fontWeight="bold" className="font-mono">{line.xVal.toFixed(1)}</text>
            <text x={padding - 10} y={line.sy + 3} fontSize="9" fill={textColor} textAnchor="end" fontWeight="bold" className="font-mono">{line.yVal.toFixed(1)}</text>
          </React.Fragment>
        ))}

        {/* Standard Axes */}
        {xAxisY >= padding && xAxisY <= height - padding && (
          <line x1={padding} y1={xAxisY} x2={width - padding} y2={xAxisY} stroke={axisColor} strokeWidth="1" />
        )}
        {yAxisX >= padding && yAxisX <= width - padding && (
          <line x1={yAxisX} y1={padding} x2={yAxisX} y2={height - padding} stroke={axisColor} strokeWidth="1" />
        )}

        {/* Simple Mode: Custom Rotation Axis */}
        {mode === 'simple' && axis === 'x' && customAxisPos >= padding && customAxisPos <= height - padding && (
          <line x1={padding} y1={customAxisPos} x2={width - padding} y2={customAxisPos} stroke="#ff7b00" strokeWidth="1.5" strokeDasharray="3,3" />
        )}
        {mode === 'simple' && axis === 'y' && customAxisPos >= padding && customAxisPos <= width - padding && (
          <line x1={customAxisPos} y1={padding} x2={customAxisPos} y2={height - padding} stroke="#ff7b00" strokeWidth="1.5" strokeDasharray="3,3" />
        )}

        {/* Advanced Mode: Clipped drawing area for function paths and region fills */}
        {mode === 'advanced' && (
          <g clipPath="url(#plotClip)">
            {enclosedRegionPath && (
              <path d={enclosedRegionPath} fill="rgba(255, 123, 0, 0.15)" stroke="none" />
            )}
            {functionPaths.map((fp) => (
              <path
                key={fp.id}
                d={fp.path}
                fill="none"
                stroke={fp.color}
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeLinejoin="round"
                opacity={0.9}
              />
            ))}
            {customAxisLine && (
              customAxisLine.type === 'vertical' ? (
                <line
                  x1={customAxisLine.x}
                  y1={customAxisLine.y1}
                  x2={customAxisLine.x}
                  y2={customAxisLine.y2}
                  stroke="#ff7b00"
                  strokeWidth="1.5"
                  strokeDasharray="3,3"
                />
              ) : (
                <line
                  x1={customAxisLine.x1}
                  y1={customAxisLine.y1}
                  x2={customAxisLine.x2}
                  y2={customAxisLine.y2}
                  stroke="#ff7b00"
                  strokeWidth="1.5"
                  strokeDasharray="3,3"
                />
              )
            )}
          </g>
        )}

        {/* Simple Mode: Function path */}
        {mode === 'simple' && (
          <path d={pathData} fill="none" stroke="url(#lineGradient)" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" filter="url(#glow)" />
        )}

        {/* Click indicator circle */}
        {mode === 'advanced' && lastClickPoint && (
          <circle
            cx={xScale(lastClickPoint.x)}
            cy={yScale(lastClickPoint.y)}
            r="4"
            fill="#ff7b00"
            stroke="white"
            strokeWidth="2"
            filter="url(#glow)"
          />
        )}
      </svg>
      <div className="absolute top-6 left-6">
        <div className="text-[10px] font-black tracking-widest px-3.5 py-2 rounded-xl backdrop-blur-md shadow-md-elevated" style={{ color: 'var(--text-tertiary)', backgroundColor: 'rgba(74, 74, 74, 0.8)', border: '1px solid var(--border)' }}>
          2D PROFILE VIEW
        </div>
      </div>
      
      {/* Manual selection mode indicator */}
      {mode === 'advanced' && (
        <div className="absolute top-6 right-6">
          <div className="text-[10px] font-black tracking-widest px-3.5 py-2 rounded-xl backdrop-blur-md shadow-md-elevated" style={{ color: '#ff7b00', backgroundColor: 'rgba(74, 74, 74, 0.8)', border: '1px solid #ff7b00' }}>
            CLICK TO SELECT REGION
          </div>
        </div>
      )}
      
      {/* Selection error message */}
      {selectionError && (
        <div className="absolute bottom-6 left-1/2 transform -translate-x-1/2">
          <div className="text-[11px] font-bold px-4 py-2 rounded-xl backdrop-blur-md shadow-md-elevated" style={{ color: '#ff4444', backgroundColor: 'rgba(50, 30, 30, 0.9)', border: '1px solid #ff4444' }}>
            {selectionError}
          </div>
        </div>
      )}
    </div>
  );
};
