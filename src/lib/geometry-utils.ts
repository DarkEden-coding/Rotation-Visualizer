import * as THREE from 'three';
import { Point, ParsedLine } from './math-utils';

export interface RevolutionGeometry {
  vertices: Float32Array;
  normals: Float32Array;
  indices: Uint32Array;
}

export const generateRevolutionGeometry = (
  profile: Point[],
  line: ParsedLine,
  segments: number = 64
): THREE.BufferGeometry | null => {
  if (profile.length < 2) return null;
  if (segments < 3) segments = 3;
  
  // Filter out invalid points
  const validProfile = profile.filter(p => 
    isFinite(p.x) && isFinite(p.y) && !isNaN(p.x) && !isNaN(p.y)
  );
  
  if (validProfile.length < 2) return null;

  const geometry = new THREE.BufferGeometry();
  const vertices: number[] = [];
  const normals: number[] = [];
  const indices: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];

  if (line.type === 'vertical') {
    const axisX = line.x ?? 0;
    
    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;
      const cosTheta = Math.cos(theta);
      const sinTheta = Math.sin(theta);

      for (let j = 0; j < validProfile.length; j++) {
        const point = validProfile[j];
        const radius = Math.abs(point.x - axisX);
        const y = point.y;

        const x = axisX + radius * cosTheta;
        const z = radius * sinTheta;

        vertices.push(x, y, z);

        const nx = cosTheta;
        const ny = 0;
        const nz = sinTheta;
        normals.push(nx, ny, nz);

        // Map normals to colors (using absolute values for better visualization)
        const colorR = Math.abs(nx) * 0.8 + 0.2;
        const colorG = Math.abs(ny) * 0.8 + 0.2;
        const colorB = Math.abs(nz) * 0.8 + 0.2;
        colors.push(colorR, colorG, colorB);

        uvs.push(i / segments, j / (validProfile.length - 1));
      }
    }
  } else {
    const m = line.m ?? 0;
    const b = line.b ?? 0;
    
    const lineAngle = Math.atan(m);
    const lineDirX = Math.cos(lineAngle);
    const lineDirY = Math.sin(lineAngle);
    
    const axisDir = new THREE.Vector3(lineDirX, lineDirY, 0).normalize();
    const perpDir = new THREE.Vector3(-lineDirY, lineDirX, 0).normalize();

    for (let i = 0; i <= segments; i++) {
      const theta = (i / segments) * Math.PI * 2;

      for (let j = 0; j < validProfile.length; j++) {
        const point = validProfile[j];
        
        const distToLine = Math.abs(m * point.x - point.y + b) / Math.sqrt(m * m + 1);
        
        const closestX = (point.x + m * point.y - m * b) / (1 + m * m);
        const closestY = m * closestX + b;
        
        const alongAxis = closestX * lineDirX + closestY * lineDirY;
        
        const rotationAxis = new THREE.Vector3(lineDirX, lineDirY, 0);
        const radiusVector = new THREE.Vector3(
          perpDir.x * distToLine,
          perpDir.y * distToLine,
          0
        );
        
        const quaternion = new THREE.Quaternion();
        quaternion.setFromAxisAngle(rotationAxis, theta);
        radiusVector.applyQuaternion(quaternion);
        
        const positionOnAxis = new THREE.Vector3(
          closestX,
          closestY,
          0
        );
        
        const finalPos = positionOnAxis.add(radiusVector);
        
        vertices.push(finalPos.x, finalPos.y, finalPos.z);
        
        const normal = radiusVector.normalize();
        normals.push(normal.x, normal.y, normal.z);

        // Map normals to colors (using absolute values for better visualization)
        const colorR = Math.abs(normal.x) * 0.8 + 0.2;
        const colorG = Math.abs(normal.y) * 0.8 + 0.2;
        const colorB = Math.abs(normal.z) * 0.8 + 0.2;
        colors.push(colorR, colorG, colorB);

        uvs.push(i / segments, j / (validProfile.length - 1));
      }
    }
  }

  for (let i = 0; i < segments; i++) {
    for (let j = 0; j < validProfile.length - 1; j++) {
      const a = i * validProfile.length + j;
      const b = ((i + 1) % (segments + 1)) * validProfile.length + j;
      const c = ((i + 1) % (segments + 1)) * validProfile.length + (j + 1);
      const d = i * validProfile.length + (j + 1);

      indices.push(a, b, d);
      indices.push(b, c, d);
    }
  }

  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();

  return geometry;
};

export const generateSimpleRevolutionGeometry = (
  points: Point[],
  axis: 'x' | 'y',
  axisOffset: number
): THREE.LatheGeometry | null => {
  if (points.length < 2) return null;

  let lathePoints: THREE.Vector2[] = [];
  
  if (axis === 'x') {
    lathePoints = points.map(p => new THREE.Vector2(Math.abs(p.y - axisOffset), p.x));
  } else {
    lathePoints = points.map(p => new THREE.Vector2(Math.abs(p.x - axisOffset), p.y));
  }

  lathePoints.sort((a, b) => a.y - b.y);

  const geometry = new THREE.LatheGeometry(lathePoints, 128);
  
  // Add color attribute based on normals
  const normalAttr = geometry.getAttribute('normal');
  const colors: number[] = [];
  
  for (let i = 0; i < normalAttr.count; i++) {
    const nx = normalAttr.getX(i);
    const ny = normalAttr.getY(i);
    const nz = normalAttr.getZ(i);
    
    // Map normals to colors (using absolute values for better visualization)
    const colorR = Math.abs(nx) * 0.8 + 0.2;
    const colorG = Math.abs(ny) * 0.8 + 0.2;
    const colorB = Math.abs(nz) * 0.8 + 0.2;
    colors.push(colorR, colorG, colorB);
  }
  
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  
  return geometry;
};
