import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

interface SectionBackground3DProps {
  /** Subtle visual accent variant per internal page */
  accent?: 'sage' | 'lavender' | 'amber' | 'terracotta';
  density?: 'low' | 'medium';
  className?: string;
}

const ACCENT_MAP = {
  sage: ['#789483', '#5D8277', '#D9D4CB'],
  lavender: ['#B9A9CF', '#789483', '#D9D4CB'],
  amber: ['#E4C58A', '#789483', '#D9D4CB'],
  terracotta: ['#DDA6A0', '#789483', '#D9D4CB'],
};

export const SectionBackground3D: React.FC<SectionBackground3DProps> = ({
  accent = 'sage',
  density = 'low',
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: true });
    } catch {
      return;
    }

    const w = container.clientWidth || 600;
    const h = container.clientHeight || 200;
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 400);
    camera.position.z = 120;

    renderer.setSize(w, h);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    container.appendChild(renderer.domElement);

    const count = density === 'medium' ? 85 : 48;
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const palette = ACCENT_MAP[accent].map((hex) => new THREE.Color(hex));

    for (let i = 0; i < count; i++) {
      pos[i * 3] = (Math.random() - 0.5) * 200;
      pos[i * 3 + 1] = (Math.random() - 0.5) * 80;
      pos[i * 3 + 2] = (Math.random() - 0.5) * 60;
      const c = palette[i % palette.length];
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    const mat = new THREE.PointsMaterial({ size: 2.0, vertexColors: true, transparent: true, opacity: 0.45 });
    const points = new THREE.Points(geo, mat);
    scene.add(points);

    const ro = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const nw = entry.contentRect.width;
        const nh = entry.contentRect.height;
        if (nw > 0 && nh > 0) {
          camera.aspect = nw / nh;
          camera.updateProjectionMatrix();
          renderer.setSize(nw, nh);
        }
      }
    });
    ro.observe(container);

    let rafId = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      points.rotation.y = t * 0.035;
      points.rotation.x = Math.sin(t * 0.08) * 0.05;
      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      geo.dispose();
      mat.dispose();
      renderer.dispose();
    };
  }, [accent, density]);

  return (
    <div
      ref={mountRef}
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
      aria-hidden="true"
    />
  );
};
