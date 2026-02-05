import { evaluate } from 'mathjs';

export interface Point {
  x: number;
  y: number;
}

export interface ParsedLine {
  type: 'slope' | 'vertical';
  m?: number;
  b?: number;
  x?: number;
}

export const generatePoints = (
  fnStr: string,
  min: number,
  max: number,
  steps: number = 100
): Point[] => {
  const points: Point[] = [];
  const stepSize = (max - min) / steps;

  for (let i = 0; i <= steps; i++) {
    const x = min + i * stepSize;
    try {
      const y = evaluate(fnStr, { x });
      if (typeof y === 'number' && !isNaN(y) && isFinite(y)) {
        points.push({ x, y });
      }
    } catch (e) {
      // Invalid math expression for this x
    }
  }
  return points;
};

export const parseFunction = (fnStr: string): boolean => {
  try {
    evaluate(fnStr, { x: 0 });
    return true;
  } catch (e) {
    return false;
  }
};

export const parseLineEquation = (lineStr: string): ParsedLine | null => {
  try {
    const trimmed = lineStr.trim().toLowerCase();
    
    // Check for vertical line: x = c
    const verticalMatch = trimmed.match(/^x\s*=\s*(-?\d+\.?\d*)$/);
    if (verticalMatch) {
      return { type: 'vertical', x: parseFloat(verticalMatch[1]) };
    }
    
    // Check for horizontal line: y = c (must be just a number, nothing else)
    const horizontalMatch = trimmed.match(/^y\s*=\s*(-?\d+\.?\d*)$/);
    if (horizontalMatch) {
      return { type: 'slope', m: 0, b: parseFloat(horizontalMatch[1]) };
    }
    
    // Check for slope-intercept: y = mx + b or any expression with x
    const slopeMatch = trimmed.match(/^y\s*=\s*(.+)/);
    if (slopeMatch) {
      const expr = slopeMatch[1];
      // Evaluate at two points to determine slope and intercept
      const y0 = evaluate(expr, { x: 0 });
      const y1 = evaluate(expr, { x: 1 });
      
      if (typeof y0 === 'number' && typeof y1 === 'number' && 
          !isNaN(y0) && !isNaN(y1) && isFinite(y0) && isFinite(y1)) {
        const m = y1 - y0;
        const b = y0;
        return { type: 'slope', m, b };
      }
    }
    
    return null;
  } catch (e) {
    return null;
  }
};

export const evaluateFunction = (fnStr: string, xVal: number): number | null => {
  try {
    const y = evaluate(fnStr, { x: xVal });
    if (typeof y === 'number' && !isNaN(y) && isFinite(y)) {
      return y;
    }
    return null;
  } catch (e) {
    return null;
  }
};

export const findIntersections = (
  fn1: string,
  fn2: string,
  domain: [number, number],
  tolerance: number = 0.001
): number[] => {
  const intersections: number[] = [];
  const [min, max] = domain;
  const steps = 200;
  const stepSize = (max - min) / steps;
  const isNearZero = (value: number): boolean => Math.abs(value) < tolerance;
  
  for (let i = 0; i < steps; i++) {
    const x1 = min + i * stepSize;
    const x2 = min + (i + 1) * stepSize;
    
    const y1_fn1 = evaluateFunction(fn1, x1);
    const y1_fn2 = evaluateFunction(fn2, x1);
    const y2_fn1 = evaluateFunction(fn1, x2);
    const y2_fn2 = evaluateFunction(fn2, x2);
    
    if (y1_fn1 === null || y1_fn2 === null || y2_fn1 === null || y2_fn2 === null) {
      continue;
    }
    
    const diff1 = y1_fn1 - y1_fn2;
    const diff2 = y2_fn1 - y2_fn2;
    
    if (isNearZero(diff1)) {
      intersections.push(x1);
    }

    if (isNearZero(diff2)) {
      intersections.push(x2);
    }

    // Sign change indicates intersection
    if (diff1 * diff2 < 0) {
      // Use bisection method to refine
      let left = x1;
      let right = x2;
      
      for (let iter = 0; iter < 50; iter++) {
        const mid = (left + right) / 2;
        const yMid_fn1 = evaluateFunction(fn1, mid);
        const yMid_fn2 = evaluateFunction(fn2, mid);
        
        if (yMid_fn1 === null || yMid_fn2 === null) break;
        
        const diffMid = yMid_fn1 - yMid_fn2;
        
        if (Math.abs(diffMid) < tolerance) {
          intersections.push(mid);
          break;
        }
        
        const diffLeft = (evaluateFunction(fn1, left) ?? 0) - (evaluateFunction(fn2, left) ?? 0);
        
        if (diffLeft * diffMid < 0) {
          right = mid;
        } else {
          left = mid;
        }
      }
    }
  }
  
  // Remove duplicates
  const sortedIntersections = intersections.sort((a, b) => a - b);
  return sortedIntersections.filter((val, idx, arr) => 
    idx === 0 || Math.abs(val - arr[idx - 1]) > tolerance * 10
  );
};

export const distanceToLine = (point: Point, line: ParsedLine): number => {
  if (line.type === 'vertical') {
    return Math.abs(point.x - (line.x ?? 0));
  } else {
    const m = line.m ?? 0;
    const b = line.b ?? 0;
    // Distance from (x0, y0) to line y = mx + b
    // or ax + by + c = 0 where a = m, b = -1, c = b
    const a = m;
    const bCoeff = -1;
    const c = b;
    return Math.abs(a * point.x + bCoeff * point.y + c) / Math.sqrt(a * a + bCoeff * bCoeff);
  }
};

export const findEnclosedRegion = (
  functions: string[],
  domain: [number, number],
  steps: number = 200
): Point[] => {
  if (functions.length < 2) return [];
  
  const [domainMin, domainMax] = domain;
  if (domainMin >= domainMax) return [];
  
  const n = functions.length;
  
  // Step 1: Find all intersection POINTS (x, y) for each pair
  const allIntersectionPoints: IntersectionPoint[] = [];
  
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const xIntersections = findIntersections(functions[i], functions[j], domain);
      for (const x of xIntersections) {
        const y = evaluateFunction(functions[i], x);
        if (y !== null && isFinite(y)) {
          allIntersectionPoints.push({ x, y, functions: [i, j] });
        }
      }
    }
  }
  
  // For 2 curves: simple case - use the two intersection points
  if (n === 2) {
    const pts = allIntersectionPoints.filter(p => 
      p.functions[0] === 0 && p.functions[1] === 1
    );
    if (pts.length < 2) return [];
    
    const xMin = Math.min(...pts.map(p => p.x));
    const xMax = Math.max(...pts.map(p => p.x));
    return buildRegionWithCentroid(functions, xMin, xMax, steps, allIntersectionPoints);
  }
  
  // Step 2: For n curves, we need n vertices (one from each of n pairs that form a cycle)
  // For 3 curves, pairs are: (0,1), (0,2), (1,2) - we need one point from each
  // For 4 curves, we'd need 4 pairs that form a cycle, etc.
  
  // Group intersections by pair
  const pairPoints: Map<string, IntersectionPoint[]> = new Map();
  for (const pt of allIntersectionPoints) {
    const key = `${pt.functions[0]},${pt.functions[1]}`;
    if (!pairPoints.has(key)) pairPoints.set(key, []);
    pairPoints.get(key)!.push(pt);
  }
  
  // For n curves, we need exactly n pairs that form a valid cycle
  // Generate all combinations of n points (one from each pair)
  const pairKeys = Array.from(pairPoints.keys());
  
  // We need at least n pairs for n curves
  if (pairKeys.length < n) return [];
  
  // Try all combinations of picking one point from each of the first n pairs
  // (for 3 curves, we need all 3 pairs)
  const requiredPairKeys = pairKeys.slice(0, n);
  const pairArrays = requiredPairKeys.map(k => pairPoints.get(k) || []);
  
  // Check each pair has at least one intersection
  for (const arr of pairArrays) {
    if (arr.length === 0) return [];
  }
  
  // Generate all combinations of vertices
  const combinations = generatePointCombinations(pairArrays);
  
  let bestRegion: Point[] = [];
  let bestArea = 0;
  
  for (const vertices of combinations) {
    // Step 3: Calculate centroid of these vertices
    const centroid = computeCentroid(vertices);
    
    // Step 4: For each function, determine which side the centroid is on
    // F_i(x,y) = y - f_i(x) for y=f(x) functions
    // The "inside" is where sgn(F_i(centroid)) matches
    const insideSigns: number[] = [];
    let validCentroid = true;
    
    for (let i = 0; i < n; i++) {
      const fVal = evaluateFunction(functions[i], centroid.x);
      if (fVal === null) {
        validCentroid = false;
        break;
      }
      // F_i(x,y) = y - f_i(x)
      const sign = Math.sign(centroid.y - fVal);
      if (sign === 0) {
        // Centroid is exactly on a curve - try small perturbation
        insideSigns.push(0);
      } else {
        insideSigns.push(sign);
      }
    }
    
    if (!validCentroid) continue;
    
    // Step 5: Build region by tracing along curves between vertices
    // Sort vertices by angle from centroid to get proper ordering
    const sortedVertices = [...vertices].sort((a, b) => {
      const angleA = Math.atan2(a.y - centroid.y, a.x - centroid.x);
      const angleB = Math.atan2(b.y - centroid.y, b.x - centroid.x);
      return angleA - angleB;
    });
    
    // Build the boundary by connecting vertices along their shared curves
    const region = buildRegionFromVertices(functions, sortedVertices, centroid, insideSigns, steps);
    
    if (region.length > 0) {
      const area = computePolygonArea(region);
      if (area > bestArea) {
        bestArea = area;
        bestRegion = region;
      }
    }
  }
  
  return bestRegion;
};

// Helper: compute centroid of points
function computeCentroid(points: Point[]): Point {
  const n = points.length;
  const sumX = points.reduce((s, p) => s + p.x, 0);
  const sumY = points.reduce((s, p) => s + p.y, 0);
  return { x: sumX / n, y: sumY / n };
}

// Helper: generate all combinations picking one element from each array
function generatePointCombinations(arrays: IntersectionPoint[][]): IntersectionPoint[][] {
  if (arrays.length === 0) return [[]];
  
  const result: IntersectionPoint[][] = [];
  const first = arrays[0];
  const rest = generatePointCombinations(arrays.slice(1));
  
  for (const val of first) {
    for (const combo of rest) {
      result.push([val, ...combo]);
    }
  }
  
  return result;
}

// Helper: build region by tracing along curves between vertices
function buildRegionFromVertices(
  functions: string[],
  vertices: IntersectionPoint[],
  centroid: Point,
  insideSigns: number[],
  steps: number
): Point[] {
  const n = vertices.length;
  const regionPoints: Point[] = [];
  
  for (let i = 0; i < n; i++) {
    const v1 = vertices[i];
    const v2 = vertices[(i + 1) % n];
    
    // Find which function connects v1 and v2
    // Both vertices must share a common function index
    const sharedFns = v1.functions.filter(f => v2.functions.includes(f));
    
    if (sharedFns.length === 0) {
      // No shared function - try to find the curve that should form this edge
      // Use the curve where the midpoint satisfies the inside condition
      const midX = (v1.x + v2.x) / 2;
      
      let bestFnIdx = -1;
      let bestDist = Infinity;
      
      for (let fnIdx = 0; fnIdx < functions.length; fnIdx++) {
        const midY = evaluateFunction(functions[fnIdx], midX);
        if (midY === null) continue;
        
        // Check if this point is on the correct side for all other functions
        let valid = true;
        for (let otherIdx = 0; otherIdx < functions.length; otherIdx++) {
          if (otherIdx === fnIdx) continue;
          const otherY = evaluateFunction(functions[otherIdx], midX);
          if (otherY === null) { valid = false; break; }
          const sign = Math.sign(midY - otherY);
          if (insideSigns[otherIdx] !== 0 && sign !== insideSigns[otherIdx]) {
            valid = false;
            break;
          }
        }
        
        if (valid) {
          const dist = Math.abs(midY - (v1.y + v2.y) / 2);
          if (dist < bestDist) {
            bestDist = dist;
            bestFnIdx = fnIdx;
          }
        }
      }
      
      if (bestFnIdx >= 0) {
        addCurveSegment(regionPoints, functions[bestFnIdx], v1, v2, steps / n);
      }
    } else {
      // Use the shared function to trace the edge
      // Pick the one that stays "inside" based on centroid signs
      let fnToUse = sharedFns[0];
      
      if (sharedFns.length > 1) {
        // Multiple shared functions - pick the one forming the inner boundary
        const midX = (v1.x + v2.x) / 2;
        let bestFn = sharedFns[0];
        let bestScore = -Infinity;
        
        for (const fnIdx of sharedFns) {
          const y = evaluateFunction(functions[fnIdx], midX);
          if (y === null) continue;
          // Prefer the curve closer to centroid
          const score = -Math.abs(y - centroid.y);
          if (score > bestScore) {
            bestScore = score;
            bestFn = fnIdx;
          }
        }
        fnToUse = bestFn;
      }
      
      addCurveSegment(regionPoints, functions[fnToUse], v1, v2, steps / n);
    }
  }
  
  return regionPoints;
}

// Helper: add points along a curve segment between two vertices
function addCurveSegment(
  regionPoints: Point[],
  fn: string,
  v1: Point,
  v2: Point,
  numSteps: number
): void {
  const xStart = v1.x;
  const xEnd = v2.x;
  const actualSteps = Math.max(10, Math.ceil(numSteps));
  const stepSize = (xEnd - xStart) / actualSteps;
  
  for (let i = 0; i <= actualSteps; i++) {
    const x = xStart + i * stepSize;
    const y = evaluateFunction(fn, x);
    if (y !== null && isFinite(y)) {
      regionPoints.push({ x, y });
    }
  }
}

// Helper: compute polygon area using shoelace formula
function computePolygonArea(points: Point[]): number {
  if (points.length < 3) return 0;
  
  let area = 0;
  for (let i = 0; i < points.length; i++) {
    const j = (i + 1) % points.length;
    area += points[i].x * points[j].y;
    area -= points[j].x * points[i].y;
  }
  
  return Math.abs(area) / 2;
}

// Helper: build region using centroid-based inside/outside detection
function buildRegionWithCentroid(
  functions: string[],
  xMin: number,
  xMax: number,
  steps: number,
  _intersectionPoints: IntersectionPoint[]
): Point[] {
  // For 2 curves, just use upper/lower boundary approach
  const stepSize = (xMax - xMin) / steps;
  const lowerBoundary: Point[] = [];
  const upperBoundary: Point[] = [];
  
  for (let i = 0; i <= steps; i++) {
    const x = xMin + i * stepSize;
    
    const yValues: number[] = [];
    for (const fn of functions) {
      const y = evaluateFunction(fn, x);
      if (y !== null && isFinite(y)) {
        yValues.push(y);
      }
    }
    
    if (yValues.length >= 2) {
      yValues.sort((a, b) => a - b);
      const lower = yValues[0];
      const upper = yValues[yValues.length - 1];
      
      if (upper - lower > 0.0001) {
        lowerBoundary.push({ x, y: lower });
        upperBoundary.push({ x, y: upper });
      }
    }
  }
  
  if (lowerBoundary.length < 2) return [];
  
  return [...lowerBoundary, ...upperBoundary.reverse()];
}

export interface IntersectionPoint extends Point {
  functions: [number, number]; // indices of intersecting functions
}

export interface EnclosedRegion {
  points: Point[];
  centroid: Point;
  area: number;
}

/**
 * Find all valid enclosed regions formed by the given functions.
 */
export const findAllEnclosedRegions = (
  functions: string[],
  domain: [number, number],
  steps: number = 200
): EnclosedRegion[] => {
  if (functions.length < 2) return [];
  
  const [domainMin, domainMax] = domain;
  if (domainMin >= domainMax) return [];
  
  const n = functions.length;
  const regions: EnclosedRegion[] = [];
  
  // Find all intersection points
  const allIntersectionPoints: IntersectionPoint[] = [];
  
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      const xIntersections = findIntersections(functions[i], functions[j], domain);
      for (const x of xIntersections) {
        const y = evaluateFunction(functions[i], x);
        if (y !== null && isFinite(y)) {
          allIntersectionPoints.push({ x, y, functions: [i, j] });
        }
      }
    }
  }
  
  // For 2 curves: simple case
  if (n === 2) {
    const pts = allIntersectionPoints.filter(p => 
      p.functions[0] === 0 && p.functions[1] === 1
    );
    if (pts.length < 2) return [];
    
    const xMin = Math.min(...pts.map(p => p.x));
    const xMax = Math.max(...pts.map(p => p.x));
    const regionPoints = buildRegionWithCentroid(functions, xMin, xMax, steps, allIntersectionPoints);
    
    if (regionPoints.length > 0) {
      const centroid = computeCentroid(regionPoints);
      const area = computePolygonArea(regionPoints);
      regions.push({ points: regionPoints, centroid, area });
    }
    return regions;
  }
  
  // For 3+ curves: find all valid combinations
  const pairPoints: Map<string, IntersectionPoint[]> = new Map();
  for (const pt of allIntersectionPoints) {
    const key = `${pt.functions[0]},${pt.functions[1]}`;
    if (!pairPoints.has(key)) pairPoints.set(key, []);
    pairPoints.get(key)!.push(pt);
  }
  
  const pairKeys = Array.from(pairPoints.keys());
  if (pairKeys.length < n) return [];
  
  const requiredPairKeys = pairKeys.slice(0, n);
  const pairArrays = requiredPairKeys.map(k => pairPoints.get(k) || []);
  
  for (const arr of pairArrays) {
    if (arr.length === 0) return [];
  }
  
  const combinations = generatePointCombinations(pairArrays);
  
  for (const vertices of combinations) {
    const centroid = computeCentroid(vertices);
    
    const insideSigns: number[] = [];
    let validCentroid = true;
    
    for (let i = 0; i < n; i++) {
      const fVal = evaluateFunction(functions[i], centroid.x);
      if (fVal === null) {
        validCentroid = false;
        break;
      }
      const sign = Math.sign(centroid.y - fVal);
      insideSigns.push(sign === 0 ? 0 : sign);
    }
    
    if (!validCentroid) continue;
    
    const sortedVertices = [...vertices].sort((a, b) => {
      const angleA = Math.atan2(a.y - centroid.y, a.x - centroid.x);
      const angleB = Math.atan2(b.y - centroid.y, b.x - centroid.x);
      return angleA - angleB;
    });
    
    const regionPoints = buildRegionFromVertices(functions, sortedVertices, centroid, insideSigns, steps);
    
    if (regionPoints.length > 0) {
      const area = computePolygonArea(regionPoints);
      if (area > 0.0001) {
        regions.push({ points: regionPoints, centroid, area });
      }
    }
  }
  
  return regions;
};

/**
 * Check if a point is inside a polygon using ray casting algorithm.
 */
export const isPointInRegion = (point: Point, region: Point[]): boolean => {
  if (region.length < 3) return false;
  
  let inside = false;
  const { x, y } = point;
  
  for (let i = 0, j = region.length - 1; i < region.length; j = i++) {
    const xi = region[i].x, yi = region[i].y;
    const xj = region[j].x, yj = region[j].y;
    
    if (((yi > y) !== (yj > y)) && (x < (xj - xi) * (y - yi) / (yj - yi) + xi)) {
      inside = !inside;
    }
  }
  
  return inside;
};

/**
 * Find which region contains the given point.
 * Returns the region index or -1 if not found.
 */
export const findRegionContainingPoint = (
  point: Point,
  regions: EnclosedRegion[]
): number => {
  for (let i = 0; i < regions.length; i++) {
    if (isPointInRegion(point, regions[i].points)) {
      return i;
    }
  }
  return -1;
};

/**
 * Get the "signature" of a point - which side of each function it's on.
 * Returns null if point is too close to any function (on boundary).
 */
const getPointSignature = (
  x: number,
  y: number,
  functions: string[],
  tolerance: number = 0.001
): number[] | null => {
  const signs: number[] = [];
  
  for (const fn of functions) {
    const fVal = evaluateFunction(fn, x);
    if (fVal === null) return null;
    
    const diff = y - fVal;
    if (Math.abs(diff) < tolerance) {
      return null; // On the boundary
    }
    signs.push(diff > 0 ? 1 : -1);
  }
  
  return signs;
};

/**
 * Check if two signatures are the same (same region).
 */
const signaturesMatch = (sig1: number[], sig2: number[]): boolean => {
  if (sig1.length !== sig2.length) return false;
  for (let i = 0; i < sig1.length; i++) {
    if (sig1[i] !== sig2[i]) return false;
  }
  return true;
};

/**
 * Flood fill based region detection from a seed point.
 * Returns the boundary points of the region containing the seed.
 */
export const floodFillRegion = (
  seedPoint: Point,
  functions: string[],
  domain: [number, number],
  range: [number, number],
  baseResolution: number = 150
): Point[] => {
  if (functions.length < 2) return [];
  
  const [xMin, xMax] = domain;
  const [yMin, yMax] = range;
  
  // Use adaptive resolution - finer near the seed point
  const resolution = baseResolution;
  const dx = (xMax - xMin) / resolution;
  const dy = (yMax - yMin) / resolution;
  
  // Boundary tolerance - smaller for better edge detection
  const boundaryTolerance = Math.min(dx, dy) * 0.5;
  
  // Get seed signature
  const seedSignature = getPointSignature(
    seedPoint.x,
    seedPoint.y,
    functions,
    boundaryTolerance
  );
  
  if (seedSignature === null) {
    return []; // Seed is on a boundary
  }
  
  // Convert seed to grid coordinates
  const seedGridX = Math.round((seedPoint.x - xMin) / dx);
  const seedGridY = Math.round((seedPoint.y - yMin) / dy);
  
  // Bounds check
  if (seedGridX < 0 || seedGridX >= resolution || 
      seedGridY < 0 || seedGridY >= resolution) {
    return [];
  }
  
  // Flood fill using BFS
  const visited = new Set<string>();
  const filled = new Set<string>();
  const queue: [number, number][] = [[seedGridX, seedGridY]];
  let touchesEdge = false;
  
  const key = (gx: number, gy: number) => `${gx},${gy}`;
  
  while (queue.length > 0) {
    const [gx, gy] = queue.shift()!;
    const k = key(gx, gy);
    
    if (visited.has(k)) continue;
    visited.add(k);
    
    // Bounds check
    if (gx < 0 || gx >= resolution || gy < 0 || gy >= resolution) continue;
    
    // Convert back to world coordinates
    const wx = xMin + gx * dx;
    const wy = yMin + gy * dy;
    
    // Get signature at this point
    const sig = getPointSignature(wx, wy, functions, boundaryTolerance);
    
    // If on boundary or different region, skip
    if (sig === null || !signaturesMatch(sig, seedSignature)) continue;
    
    // Mark as filled
    filled.add(k);

    if (gx === 0 || gy === 0 || gx === resolution - 1 || gy === resolution - 1) {
      touchesEdge = true;
    }
    
    // Add 4-connected neighbors
    queue.push([gx + 1, gy]);
    queue.push([gx - 1, gy]);
    queue.push([gx, gy + 1]);
    queue.push([gx, gy - 1]);
  }
  
  if (filled.size === 0 || touchesEdge) return [];
  
  // Extract boundary points from filled region
  return extractBoundaryFromGrid(filled, functions, xMin, yMin, dx, dy);
};

/**
 * Extract boundary points from a filled grid region.
 * Returns an ordered list of boundary points.
 */
const extractBoundaryFromGrid = (
  filled: Set<string>,
  functions: string[],
  xMin: number,
  yMin: number,
  dx: number,
  dy: number
): Point[] => {
  const key = (gx: number, gy: number) => `${gx},${gy}`;
  
  // Find all boundary cells (filled cells adjacent to non-filled cells)
  const boundaryCells: [number, number][] = [];
  
  for (const k of filled) {
    const [gxStr, gyStr] = k.split(',');
    const gx = parseInt(gxStr);
    const gy = parseInt(gyStr);
    
    // Check if any neighbor is not filled (boundary cell)
    const neighbors = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (const [ndx, ndy] of neighbors) {
      const nx = gx + ndx;
      const ny = gy + ndy;
      if (!filled.has(key(nx, ny))) {
        boundaryCells.push([gx, gy]);
        break;
      }
    }
  }
  
  if (boundaryCells.length === 0) return [];
  
  // Refine boundary points by finding actual function intersections
  const refinedBoundary: Point[] = [];
  
  // Sample boundary at higher resolution along the curve
  for (const [gx, gy] of boundaryCells) {
    const wx = xMin + gx * dx;
    const wy = yMin + gy * dy;
    
    // Find the closest function value at this x
    let bestPoint: Point | null = null;
    let minDist = Infinity;
    
    for (const fn of functions) {
      const fVal = evaluateFunction(fn, wx);
      if (fVal !== null && isFinite(fVal)) {
        const dist = Math.abs(wy - fVal);
        if (dist < minDist && dist < dy * 2) {
          minDist = dist;
          bestPoint = { x: wx, y: fVal };
        }
      }
    }
    
    if (bestPoint) {
      refinedBoundary.push(bestPoint);
    } else {
      refinedBoundary.push({ x: wx, y: wy });
    }
  }
  
  // Sort boundary points to form a proper polygon (angular sort around centroid)
  if (refinedBoundary.length < 3) return refinedBoundary;
  
  const centroid = {
    x: refinedBoundary.reduce((s, p) => s + p.x, 0) / refinedBoundary.length,
    y: refinedBoundary.reduce((s, p) => s + p.y, 0) / refinedBoundary.length
  };
  
  refinedBoundary.sort((a, b) => {
    const angleA = Math.atan2(a.y - centroid.y, a.x - centroid.x);
    const angleB = Math.atan2(b.y - centroid.y, b.x - centroid.x);
    return angleA - angleB;
  });
  
  // Subsample if too many points for performance
  if (refinedBoundary.length > 500) {
    const step = Math.ceil(refinedBoundary.length / 500);
    return refinedBoundary.filter((_, i) => i % step === 0);
  }
  
  return refinedBoundary;
};

/**
 * High-resolution flood fill that uses adaptive sampling near intersections.
 * Better for finding small regions at function intersection edges.
 */
export const floodFillRegionHighRes = (
  seedPoint: Point,
  functions: string[],
  domain: [number, number],
  range: [number, number]
): Point[] => {
  if (functions.length < 2) return [];
  
  const [xMin, xMax] = domain;
  const [yMin, yMax] = range;
  
  // Find all intersection points to identify "hot zones"
  const intersections: Point[] = [];
  for (let i = 0; i < functions.length; i++) {
    for (let j = i + 1; j < functions.length; j++) {
      const xIntersects = findIntersections(functions[i], functions[j], domain);
      for (const x of xIntersects) {
        const y = evaluateFunction(functions[i], x);
        if (y !== null) {
          intersections.push({ x, y });
        }
      }
    }
  }
  
  // Determine base resolution based on domain size
  const domainSize = Math.max(xMax - xMin, yMax - yMin);
  const baseRes = 200;
  
  // Use higher resolution if seed is near an intersection
  let resolution = baseRes;
  for (const inter of intersections) {
    const dist = Math.sqrt(
      Math.pow(seedPoint.x - inter.x, 2) + 
      Math.pow(seedPoint.y - inter.y, 2)
    );
    if (dist < domainSize * 0.15) {
      resolution = Math.max(resolution, 350); // Higher res near intersections
    }
  }
  
  return floodFillRegion(seedPoint, functions, domain, range, resolution);
};
