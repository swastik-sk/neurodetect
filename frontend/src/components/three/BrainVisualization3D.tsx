import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

export type Brain3DVariant = 'dashboard' | 'analysis' | 'results' | 'waveforms';

interface BrainVisualization3DProps {
  variant?: Brain3DVariant;
  /** Highlighted cortical focus: 'frontal' | 'central' | 'parietal' | 'occipital' | 'all' */
  activeRegion?: string;
  /** Whether elevated slowing / Class B state is active */
  isElevatedSlowing?: boolean;
  /** Processing pulse speed multiplier */
  isProcessing?: boolean;
  height?: number;
  className?: string;
}

export const BrainVisualization3D: React.FC<BrainVisualization3DProps> = ({
  variant = 'dashboard',
  activeRegion = 'all',
  isElevatedSlowing = false,
  isProcessing = false,
  height = 300,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef({ activeRegion, isElevatedSlowing, isProcessing });
  const [fallback, setFallback] = useState(false);

  useEffect(() => {
    propsRef.current = { activeRegion, isElevatedSlowing, isProcessing };
  }, [activeRegion, isElevatedSlowing, isProcessing]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFallback(true);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let width = container.clientWidth || 360;
    const h = container.clientHeight || height;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, width / h, 0.1, 800);
    camera.position.set(0, 12, variant === 'waveforms' ? 195 : 180);

    renderer.setSize(width, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const group = new THREE.Group();
    scene.add(group);

    // Deterministic cortical nodes
    let seed = variant === 'analysis' ? 801 : variant === 'results' ? 907 : 503;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    const count = 680;
    const positions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const baseVecs: THREE.Vector3[] = [];

    const cTeal = new THREE.Color('#5D8277');
    const cSage = new THREE.Color('#789483');
    const cTerracotta = new THREE.Color('#DDA6A0');
    const cAmber = new THREE.Color('#E4C58A');
    const cLavender = new THREE.Color('#B9A9CF');

    for (let i = 0; i < count; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const theta = rand() * Math.PI * 2;
      const phi = Math.acos(2 * rand() - 1);

      const rX = 34 * (0.88 + 0.22 * Math.sin(phi * 2));
      const rY = 38 * (0.92 + 0.16 * Math.cos(theta * 3));
      const rZ = 48 * (0.9 + 0.16 * Math.sin(phi * 3));
      const gyri = Math.sin(phi * 11) * Math.cos(theta * 9) * 2.8;

      const x = side * (Math.abs(Math.sin(phi) * Math.cos(theta)) * rX + 3.2 + gyri * 0.3);
      let y = Math.cos(phi) * rY + gyri * 0.35;
      const z = Math.sin(phi) * Math.sin(theta) * rZ + gyri * 0.4;
      if (y < -11) y *= 0.85;

      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      baseVecs.push(new THREE.Vector3(x, y, z));

      const c = new THREE.Color().lerpColors(cSage, cTeal, (z + 50) / 100);
      colors[i * 3] = c.r;
      colors[i * 3 + 1] = c.g;
      colors[i * 3 + 2] = c.b;
    }

    const ptsGeo = new THREE.BufferGeometry();
    ptsGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    ptsGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    const ptsMat = new THREE.PointsMaterial({ size: 2.3, vertexColors: true, transparent: true, opacity: 0.9 });
    group.add(new THREE.Points(ptsGeo, ptsMat));

    // Synaptic lines
    const lineCoords: number[] = [];
    for (let i = 0; i < baseVecs.length; i += 2) {
      let c = 0;
      for (let j = i + 2; j < baseVecs.length; j += 2) {
        if (baseVecs[i].distanceTo(baseVecs[j]) < 13 && c < 2) {
          lineCoords.push(
            baseVecs[i].x,
            baseVecs[i].y,
            baseVecs[i].z,
            baseVecs[j].x,
            baseVecs[j].y,
            baseVecs[j].z
          );
          c++;
        }
      }
    }
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute('position', new THREE.Float32BufferAttribute(lineCoords, 3));
    const lineMat = new THREE.LineBasicMaterial({ color: 0x789483, transparent: true, opacity: 0.25 });
    group.add(new THREE.LineSegments(lineGeo, lineMat));

    // 10-20 Electrode Spatial Markers
    const electrodeCoords: Record<string, [number, number, number]> = {
      Fp1: [-16, 22, 42],
      Fp2: [16, 22, 42],
      C3: [-28, 32, 4],
      C4: [28, 32, 4],
      P3: [-24, 26, -26],
      P4: [24, 26, -26],
      O1: [-14, 8, -46],
      O2: [14, 8, -46],
    };
    const markerGeo = new THREE.SphereGeometry(2.1, 12, 12);
    const markerMeshes: { name: string; mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }[] = [];
    Object.entries(electrodeCoords).forEach(([name, [ex, ey, ez]]) => {
      const mat = new THREE.MeshBasicMaterial({ color: 0x5d8277, transparent: true, opacity: 0.85 });
      const mesh = new THREE.Mesh(markerGeo, mat);
      mesh.position.set(ex, ey, ez);
      group.add(mesh);
      markerMeshes.push({ name, mesh, mat });
    });

    // Mouse parallax
    let mx = 0;
    let my = 0;
    const onMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      mx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      my = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    };
    container.addEventListener('pointermove', onMove);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const nh = entry.contentRect.height;
        if (w > 0 && nh > 0) {
          width = w;
          camera.aspect = w / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(w, nh);
        }
      }
    });
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const { activeRegion: region, isElevatedSlowing: slowing, isProcessing: proc } = propsRef.current;

      if (!prefersReducedMotion) {
        const speed = proc ? 0.45 : 0.16;
        group.rotation.y = t * speed + mx * 0.35;
        group.rotation.x = 0.14 + my * 0.2;
      }

      // Dynamic color & electrode feedback
      const colAttr = ptsGeo.getAttribute('color') as THREE.BufferAttribute;
      for (let i = 0; i < count; i++) {
        const v = baseVecs[i];
        let targetCol = slowing ? cTerracotta : cTeal;
        if (region === 'frontal' && v.z > 15) targetCol = cTeal;
        else if (region === 'central' && Math.abs(v.z) <= 18) targetCol = cLavender;
        else if (region === 'parietal' && v.z < -8 && v.z > -32) targetCol = cTerracotta;
        else if (region === 'occipital' && v.z <= -30) targetCol = cAmber;
        else if (!slowing) targetCol = i % 3 === 0 ? cSage : cTeal;

        colAttr.setXYZ(i, targetCol.r, targetCol.g, targetCol.b);
      }
      colAttr.needsUpdate = true;

      markerMeshes.forEach(({ name, mesh, mat }, idx) => {
        const isMatch =
          region === 'all' ||
          (region === 'frontal' && name.startsWith('Fp')) ||
          (region === 'central' && name.startsWith('C')) ||
          (region === 'parietal' && name.startsWith('P')) ||
          (region === 'occipital' && name.startsWith('O')) ||
          region.toLowerCase() === name.toLowerCase();

        const pulse = 1 + (isMatch ? 0.28 * Math.sin(t * 4 + idx) : 0);
        mesh.scale.setScalar(isMatch ? 1.25 * pulse : 0.75);
        mat.color.set(slowing ? '#DDA6A0' : isMatch ? '#5D8277' : '#B0ABA0');
        mat.opacity = isMatch ? 0.95 : 0.45;
      });

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      container.removeEventListener('pointermove', onMove);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      ptsGeo.dispose();
      ptsMat.dispose();
      lineGeo.dispose();
      lineMat.dispose();
      markerGeo.dispose();
      markerMeshes.forEach((m) => m.mat.dispose());
      renderer.dispose();
    };
  }, [variant, height]);

  if (fallback) {
    return (
      <div
        className={`flex items-center justify-center border border-[#E2DDD5] bg-[#FAF9F6] text-xs text-[#858983] ${className}`}
        style={{ height }}
      >
        3D Cortical Spatial Map (WebGL Unavailable)
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      style={{ height }}
      className={`relative w-full overflow-hidden ${className}`}
      aria-label="3D brain spatial activity visualization"
    />
  );
};
