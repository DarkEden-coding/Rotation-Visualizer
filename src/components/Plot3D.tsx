import { useMemo, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, PerspectiveCamera, Grid, GizmoHelper, GizmoViewport, Line } from '@react-three/drei';
import * as THREE from 'three';
import { Point, ParsedLine } from '../lib/math-utils';
import { generateRevolutionGeometry, generateSimpleRevolutionGeometry } from '../lib/geometry-utils';

interface FunctionPoints {
  id: string;
  color: string;
  expression: string;
  points: Point[];
}

interface Plot3DProps {
  mode: 'simple' | 'advanced';
  points: Point[];
  axis: 'x' | 'y';
  axisOffset: number;
  wireframe?: boolean;
  enclosedRegion?: Point[];
  customAxis?: ParsedLine | null;
  functionPoints?: FunctionPoints[];
}

interface RevolvingSurfaceProps {
  mode: 'simple' | 'advanced';
  points: Point[];
  axis: 'x' | 'y';
  axisOffset: number;
  wireframe: boolean;
  enclosedRegion?: Point[];
  customAxis?: ParsedLine | null;
}

const RevolvingSurface = ({
  mode,
  points,
  axis,
  axisOffset,
  wireframe,
  enclosedRegion = [],
  customAxis
}: RevolvingSurfaceProps) => {
  const geometry = useMemo(() => {
    if (mode === 'simple') {
      if (points.length < 2) return null;
      return generateSimpleRevolutionGeometry(points, axis, axisOffset);
    } else {
      if (enclosedRegion.length < 2 || !customAxis) return null;
      return generateRevolutionGeometry(enclosedRegion, customAxis, 64);
    }
  }, [mode, points, axis, axisOffset, enclosedRegion, customAxis]);

  const rotation: [number, number, number] = 
    mode === 'simple' && axis === 'x' ? [0, 0, -Math.PI / 2] : [0, 0, 0];
  const position: [number, number, number] = 
    mode === 'simple' && axis === 'x' ? [0, axisOffset, 0] : 
    mode === 'simple' && axis === 'y' ? [axisOffset, 0, 0] : 
    [0, 0, 0];

  if (!geometry) return null;

  return (
    <mesh rotation={rotation} position={position} castShadow receiveShadow>
      <primitive object={geometry} attach="geometry" />
      <meshPhysicalMaterial
        vertexColors
        side={THREE.DoubleSide}
        wireframe={wireframe}
        roughness={0.3}
        metalness={0.2}
        clearcoat={0.5}
        clearcoatRoughness={0.2}
      />
    </mesh>
  );
};

export const Plot3D = ({
  mode,
  points,
  axis,
  axisOffset,
  wireframe = false,
  enclosedRegion = [],
  customAxis,
  functionPoints = []
}: Plot3DProps) => {
  const axisLinePoints = useMemo(() => {
    if (mode === 'simple') {
      return [
        [axis === 'x' ? -20 : axisOffset, axis === 'x' ? axisOffset : -20, 0],
        [axis === 'x' ? 20 : axisOffset, axis === 'x' ? axisOffset : 20, 0]
      ] as [number, number, number][];
    } else if (customAxis) {
      if (customAxis.type === 'vertical') {
        const x = customAxis.x ?? 0;
        return [
          [x, -20, 0],
          [x, 20, 0]
        ] as [number, number, number][];
      } else {
        const m = customAxis.m ?? 0;
        const b = customAxis.b ?? 0;
        return [
          [-20, m * -20 + b, 0],
          [20, m * 20 + b, 0]
        ] as [number, number, number][];
      }
    }
    return [[0, 0, 0], [0, 0, 0]] as [number, number, number][];
  }, [mode, axis, axisOffset, customAxis]);

  const enclosedRegionGeometry = useMemo(() => {
    if (mode !== 'advanced' || enclosedRegion.length < 3) return null;
    const shape = new THREE.Shape();
    shape.moveTo(enclosedRegion[0].x, enclosedRegion[0].y);
    for (let i = 1; i < enclosedRegion.length; i++) {
      shape.lineTo(enclosedRegion[i].x, enclosedRegion[i].y);
    }
    shape.closePath();
    return new THREE.ShapeGeometry(shape);
  }, [mode, enclosedRegion]);

  return (
    <div className="w-full h-full relative transition-all duration-300" style={{ backgroundColor: '#2a2a2a' }}>
      <Canvas shadows camera={{ position: [10, 10, 10], fov: 45 }}>
        <PerspectiveCamera makeDefault position={[12, 12, 12]} />
        <OrbitControls makeDefault minDistance={2} maxDistance={50} enableDamping />

        <ambientLight intensity={0.8} />
        <spotLight position={[20, 20, 20]} intensity={2} angle={0.2} penumbra={1} castShadow />
        <directionalLight position={[-10, 10, 5]} intensity={1} />
        <directionalLight position={[10, -10, -5]} intensity={0.5} />
        <pointLight position={[0, 15, 0]} intensity={1} color="#ffffff" />

        <Suspense fallback={null}>
          {/* X, Y, Z Axis Lines - RGB color coding */}
          <Line points={[[-15, 0, 0], [15, 0, 0]]} color="#ff4444" lineWidth={2} />
          <Line points={[[0, -15, 0], [0, 15, 0]]} color="#44ff44" lineWidth={2} />
          <Line points={[[0, 0, -15], [0, 0, 15]]} color="#4444ff" lineWidth={2} />

          <RevolvingSurface
            mode={mode}
            points={points}
            axis={axis}
            axisOffset={axisOffset}
            wireframe={wireframe}
            enclosedRegion={enclosedRegion}
            customAxis={customAxis}
          />
          
          {/* Render individual function profiles in 2D within the 3D space */}
          {mode === 'advanced' && functionPoints.map((fp) => fp.points.length >= 2 && (
            <Line
              key={fp.id}
              points={fp.points.map(p => [p.x, p.y, 0]) as [number, number, number][]}
              color={fp.color}
              lineWidth={3}
            />
          ))}

          {/* Shaded enclosed region on the XY plane */}
          {mode === 'advanced' && enclosedRegionGeometry && (
            <mesh geometry={enclosedRegionGeometry}>
              <meshBasicMaterial 
                color="#ff7b00" 
                transparent 
                opacity={0.3} 
                side={THREE.DoubleSide}
                depthWrite={false}
              />
            </mesh>
          )}

          <Line
            points={axisLinePoints}
            color="#ff7b00"
            lineWidth={2.5}
            dashed
            dashSize={0.3}
            gapSize={0.2}
          />
          <Grid
            infiniteGrid
            fadeDistance={50}
            fadeStrength={2}
            sectionColor="#555555"
            cellColor="#3a3a3a"
            sectionThickness={2}
            cellSize={2}
            sectionSize={10}
          />
        </Suspense>

        <GizmoHelper alignment="bottom-right" margin={[80, 80]}>
          <GizmoViewport axisColors={['#ff4444', '#44ff44', '#4444ff']} labelColor="#e8e8e8" />
        </GizmoHelper>
      </Canvas>
      <div className="absolute top-6 left-6 flex flex-col gap-2.5 pointer-events-none">
        <div className="text-[10px] font-black tracking-widest px-3.5 py-2 rounded-xl backdrop-blur-md shadow-md-elevated" style={{ color: 'var(--text-secondary)', backgroundColor: 'rgba(74, 74, 74, 0.8)', border: '1px solid var(--border)' }}>
          3D SURFACE RENDER
        </div>
        {mode === 'simple' ? (
          <div className="text-[10px] font-mono font-bold px-3.5 py-2 rounded-xl backdrop-blur-md shadow-md-elevated" style={{ color: 'var(--text-tertiary)', backgroundColor: 'rgba(74, 74, 74, 0.8)', border: '1px solid var(--border)' }}>
            AXIS: {axis.toUpperCase()} = {axisOffset.toFixed(2)}
          </div>
        ) : (
          <div className="text-[10px] font-mono font-bold px-3.5 py-2 rounded-xl backdrop-blur-md shadow-md-elevated" style={{ color: 'var(--text-tertiary)', backgroundColor: 'rgba(74, 74, 74, 0.8)', border: '1px solid var(--border)' }}>
            MODE: ADVANCED
          </div>
        )}
      </div>
    </div>
  );
};
