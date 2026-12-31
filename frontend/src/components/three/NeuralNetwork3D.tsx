import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';

interface NeuralNetwork3DProps {
  /** Scroll progress 0..1 to drive subtle camera & cortical rotation */
  scrollProgress?: number;
  /** Triggers the cinematic portal warp toward the neural core */
  isEnteringPlatform?: boolean;
  /** Optional height class; defaults to full container */
  className?: string;
}

function isWebGLAvailable(): boolean {
  try {
    const canvas = document.createElement('canvas');
    return !!(
      window.WebGLRenderingContext &&
      (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
    );
  } catch {
    return false;
  }
}

export const NeuralNetwork3D: React.FC<NeuralNetwork3DProps> = ({
  scrollProgress = 0,
  isEnteringPlatform = false,
  className = '',
}) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const scrollRef = useRef(scrollProgress);
  const enteringRef = useRef(isEnteringPlatform);
  const [webglOk, setWebglOk] = useState(true);

  useEffect(() => {
    scrollRef.current = scrollProgress;
  }, [scrollProgress]);

  useEffect(() => {
    enteringRef.current = isEnteringPlatform;
  }, [isEnteringPlatform]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    if (!isWebGLAvailable()) {
      setWebglOk(false);
      return;
    }

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isMobile = window.innerWidth < 768;

    let width = container.clientWidth || 640;
    let height = container.clientHeight || 560;

    // 1. Scene & Camera
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0xf7f3ea, 0.0018);

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 1200);
    camera.position.set(0, 8, 255);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, isMobile ? 1.5 : 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    // 2. Warm Medical-Scientific Lighting
    const ambient = new THREE.AmbientLight(0xf7f3ea, 1.35);
    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(0xfffcf6, 1.5);
    keyLight.position.set(140, 180, 120);
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xff168b, 1.15);
    rimLight.position.set(-140, -90, -80);
    scene.add(rimLight);

    const warmFill = new THREE.PointLight(0x00d9f5, 1.05, 440);
    warmFill.position.set(70, -60, 110);
    scene.add(warmFill);

    // Master groups for multi-layer depth
    const brainRoot = new THREE.Group();
    scene.add(brainRoot);

    const bgParticlesGroup = new THREE.Group();
    scene.add(bgParticlesGroup);

    // Vibrant Futuristic Brand Palette
    const colTeal = new THREE.Color('#00D9F5');
    const colSage = new THREE.Color('#FF168B');
    const colPaleSage = new THREE.Color('#E6C9F5');
    const colLavender = new THREE.Color('#B026FF');
    const colTerracotta = new THREE.Color('#D50078');
    const colAmber = new THREE.Color('#269BFF');

    // Deterministic PRNG for consistent anatomical geometry
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // 3. Layer 1 (Midground): Anatomical Dual-Hemisphere Cortical Nodes
    const nodeCount = isMobile ? 750 : 1550;
    const nodePositions = new Float32Array(nodeCount * 3);
    const nodeColors = new Float32Array(nodeCount * 3);
    const nodes: THREE.Vector3[] = [];

    for (let i = 0; i < nodeCount; i++) {
      const side = rand() > 0.5 ? 1 : -1;
      const u = rand();
      const v = rand();
      const theta = u * Math.PI * 2;
      const phi = Math.acos(2 * v - 1);

      const rX = 43 * (0.86 + 0.26 * Math.sin(phi * 2));
      const rY = 48 * (0.92 + 0.18 * Math.cos(theta * 3));
      const rZ = 60 * (0.9 + 0.18 * Math.sin(phi * 3));

      const sulci =
        Math.sin(phi * 13) * Math.cos(theta * 11) * 3.9 +
        Math.sin(phi * 7) * Math.sin(theta * 5) * 2.5;

      let x = side * (Math.abs(Math.sin(phi) * Math.cos(theta)) * rX + 4.2 + sulci * 0.35);
      let y = Math.cos(phi) * rY + sulci * 0.42;
      const z = Math.sin(phi) * Math.sin(theta) * rZ + sulci * 0.52;

      if (y < -14) y *= 0.85;

      const idx = i * 3;
      nodePositions[idx] = x;
      nodePositions[idx + 1] = y;
      nodePositions[idx + 2] = z;
      nodes.push(new THREE.Vector3(x, y, z));

      // Anatomical color distribution
      const lobeMix = (z + 62) / 124;
      const c = new THREE.Color().lerpColors(colSage, colTeal, lobeMix);
      if (Math.abs(x) < 12) {
        c.lerp(colLavender, 0.35);
      } else if (rand() > 0.9) {
        c.lerp(colTerracotta, 0.45);
      } else if (rand() > 0.86) {
        c.lerp(colAmber, 0.35);
      } else if (y > 24) {
        c.lerp(colPaleSage, 0.25);
      }

      nodeColors[idx] = c.r;
      nodeColors[idx + 1] = c.g;
      nodeColors[idx + 2] = c.b;
    }

    const nodeGeo = new THREE.BufferGeometry();
    nodeGeo.setAttribute('position', new THREE.BufferAttribute(nodePositions, 3));
    nodeGeo.setAttribute('color', new THREE.BufferAttribute(nodeColors, 3));

    const nodeMat = new THREE.PointsMaterial({
      size: isMobile ? 2.4 : 2.2,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      sizeAttenuation: true,
    });
    const nodeCloud = new THREE.Points(nodeGeo, nodeMat);
    brainRoot.add(nodeCloud);

    // 4. Layer 2: Synaptic Neural Pathways (LineSegments)
    const edgeCoords: number[] = [];
    const edgeColors: number[] = [];
    const edgePairs: [THREE.Vector3, THREE.Vector3, THREE.Color][] = [];
    const maxConnDist = isMobile ? 15.5 : 13.8;

    for (let i = 0; i < nodes.length; i += 2) {
      let conns = 0;
      for (let j = i + 2; j < nodes.length; j += 2) {
        const d = nodes[i].distanceTo(nodes[j]);
        if (d < maxConnDist && conns < 3) {
          edgeCoords.push(
            nodes[i].x,
            nodes[i].y,
            nodes[i].z,
            nodes[j].x,
            nodes[j].y,
            nodes[j].z
          );
          const ec = (i + j) % 7 === 0 ? colLavender : (i + j) % 5 === 0 ? colTeal : colSage;
          edgeColors.push(ec.r, ec.g, ec.b, ec.r, ec.g, ec.b);
          edgePairs.push([nodes[i], nodes[j], ec]);
          conns++;
        }
      }
    }

    const edgeGeo = new THREE.BufferGeometry();
    edgeGeo.setAttribute('position', new THREE.Float32BufferAttribute(edgeCoords, 3));
    edgeGeo.setAttribute('color', new THREE.Float32BufferAttribute(edgeColors, 3));
    const edgeMat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.24,
    });
    const edgeMesh = new THREE.LineSegments(edgeGeo, edgeMat);
    brainRoot.add(edgeMesh);

    // 5. Layer 3 (Foreground): Action-Potential Signal Particles flowing along pathways
    const pulseCount = isMobile ? 45 : 95;
    const pulsePositions = new Float32Array(pulseCount * 3);
    const pulseColors = new Float32Array(pulseCount * 3);
    const pulseStates = Array.from({ length: pulseCount }, (_, idx) => {
      const pairIdx = Math.floor(rand() * Math.max(1, edgePairs.length));
      const palette = [colTeal, colAmber, colTerracotta, colLavender];
      const c = palette[idx % palette.length];
      pulseColors[idx * 3] = c.r;
      pulseColors[idx * 3 + 1] = c.g;
      pulseColors[idx * 3 + 2] = c.b;
      return {
        edgeIdx: pairIdx,
        t: rand(),
        speed: 0.006 + rand() * 0.012,
      };
    });

    const pulseGeo = new THREE.BufferGeometry();
    pulseGeo.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));
    pulseGeo.setAttribute('color', new THREE.BufferAttribute(pulseColors, 3));
    const pulseMat = new THREE.PointsMaterial({
      size: isMobile ? 3.8 : 3.6,
      vertexColors: true,
      transparent: true,
      opacity: 0.95,
      sizeAttenuation: true,
    });
    const pulseMesh = new THREE.Points(pulseGeo, pulseMat);
    brainRoot.add(pulseMesh);

    // Subtle orbital telemetry ring around cortex
    const ringGeo = new THREE.RingGeometry(82, 82.45, 96);
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xd9a69a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.22,
    });
    const ringMesh = new THREE.Mesh(ringGeo, ringMat);
    ringMesh.rotation.x = Math.PI * 0.42;
    ringMesh.rotation.y = Math.PI * 0.1;
    brainRoot.add(ringMesh);

    // 6. Layer 4 (Background & Foreground Depth): Floating Atmospheric Particles
    const ambientCount = isMobile ? 90 : 220;
    const ambientPos = new Float32Array(ambientCount * 3);
    const ambientCol = new Float32Array(ambientCount * 3);
    for (let i = 0; i < ambientCount; i++) {
      ambientPos[i * 3] = (rand() - 0.5) * 340;
      ambientPos[i * 3 + 1] = (rand() - 0.5) * 240;
      ambientPos[i * 3 + 2] = (rand() - 0.5) * 260;
      const c = i % 3 === 0 ? colPaleSage : i % 3 === 1 ? colLavender : colAmber;
      ambientCol[i * 3] = c.r;
      ambientCol[i * 3 + 1] = c.g;
      ambientCol[i * 3 + 2] = c.b;
    }
    const ambientGeo = new THREE.BufferGeometry();
    ambientGeo.setAttribute('position', new THREE.BufferAttribute(ambientPos, 3));
    ambientGeo.setAttribute('color', new THREE.BufferAttribute(ambientCol, 3));
    const ambientMat = new THREE.PointsMaterial({
      size: 1.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.42,
    });
    const ambientCloud = new THREE.Points(ambientGeo, ambientMat);
    bgParticlesGroup.add(ambientCloud);

    // Mouse & Drag Interaction
    let targetMouseX = 0;
    let targetMouseY = 0;
    let currentMouseX = 0;
    let currentMouseY = 0;
    let isDragging = false;
    let dragOffsetY = 0;
    let dragOffsetX = 0;
    let lastX = 0;
    let lastY = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
      const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      targetMouseX = Math.max(-1, Math.min(1, nx));
      targetMouseY = Math.max(-1, Math.min(1, ny));

      if (isDragging) {
        dragOffsetY += (e.clientX - lastX) * 0.006;
        dragOffsetX += (e.clientY - lastY) * 0.005;
        dragOffsetX = Math.max(-0.65, Math.min(0.65, dragOffsetX));
        lastX = e.clientX;
        lastY = e.clientY;
      }
    };
    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onPointerUp = () => {
      isDragging = false;
    };

    container.addEventListener('pointermove', onPointerMove);
    container.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointerup', onPointerUp);

    // Resize Observer
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = entry.contentRect.width;
        const h = entry.contentRect.height;
        if (w > 0 && h > 0) {
          width = w;
          height = h;
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    // Entrance & Animation Loop
    let rafId = 0;
    const clock = new THREE.Clock();
    let entranceT = 0;
    let warpT = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.getElapsedTime();

      if (entranceT < 1) {
        entranceT = Math.min(1, entranceT + dt * 0.9);
      }
      const easeOut = 1 - Math.pow(1 - entranceT, 3);

      // Smooth mouse interpolation
      currentMouseX += (targetMouseX - currentMouseX) * 0.05;
      currentMouseY += (targetMouseY - currentMouseY) * 0.05;

      // Portal warp animation when clicking Explore Platform
      if (enteringRef.current) {
        warpT = Math.min(1, warpT + dt * 1.45);
      } else {
        warpT = Math.max(0, warpT - dt * 2.0);
      }

      const scroll = scrollRef.current;

      // Cinematic camera motion + scroll + portal zoom
      const baseZ = 285 - easeOut * 38 - scroll * 35 - warpT * 185;
      camera.position.z = baseZ;
      camera.position.x = currentMouseX * 14 + Math.sin(elapsed * 0.25) * 3;
      camera.position.y = 8 - currentMouseY * 10 - scroll * 14;
      camera.lookAt(0, 0, 0);

      // Gentle cortical rotation
      if (!prefersReducedMotion) {
        brainRoot.rotation.y =
          elapsed * 0.11 + dragOffsetY + currentMouseX * 0.28 + scroll * 0.85;
        brainRoot.rotation.x =
          0.12 + dragOffsetX + currentMouseY * 0.18 + Math.sin(elapsed * 0.3) * 0.04;
        bgParticlesGroup.rotation.y = -elapsed * 0.03 + currentMouseX * 0.08;
        ringMesh.rotation.z = elapsed * 0.08;
      }

      // Scale & pulse expansion during entrance and portal transition
      const s = 0.86 + easeOut * 0.14 + warpT * 0.42;
      brainRoot.scale.set(s, s, s);
      nodeMat.opacity = Math.max(0.2, 0.88 - warpT * 0.35);
      edgeMat.opacity = Math.min(0.65, 0.24 + warpT * 0.38);

      // Update action-potential particles along synaptic pathways
      if (!prefersReducedMotion && edgePairs.length > 0) {
        const posAttr = pulseGeo.getAttribute('position') as THREE.BufferAttribute;
        for (let i = 0; i < pulseStates.length; i++) {
          const st = pulseStates[i];
          st.t += st.speed * (1 + warpT * 3.5);
          if (st.t >= 1) {
            st.t = 0;
            st.edgeIdx = (st.edgeIdx + 13) % edgePairs.length;
          }
          const [a, b] = edgePairs[st.edgeIdx];
          posAttr.setXYZ(
            i,
            a.x + (b.x - a.x) * st.t,
            a.y + (b.y - a.y) * st.t,
            a.z + (b.z - a.z) * st.t
          );
        }
        posAttr.needsUpdate = true;
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      container.removeEventListener('pointermove', onPointerMove);
      container.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointerup', onPointerUp);
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      nodeGeo.dispose();
      nodeMat.dispose();
      edgeGeo.dispose();
      edgeMat.dispose();
      pulseGeo.dispose();
      pulseMat.dispose();
      ringGeo.dispose();
      ringMat.dispose();
      ambientGeo.dispose();
      ambientMat.dispose();
      renderer.dispose();
    };
  }, []);

  if (!webglOk) {
    return (
      <div
        className={`flex items-center justify-center border border-[#C9E7FF] bg-[#C9E7FF] text-center p-8 ${className}`}
      >
        <div>
          <p className="font-['JetBrains_Mono',monospace] text-[10px] uppercase tracking-[0.2em] text-[#FF168B] mb-2">
            Cortical Connectome Model
          </p>
          <p className="font-['Cormorant_Garamond',serif] text-2xl text-[#0B2038]">
            1,550 Cortical Nodes · 10-20 Montage Active
          </p>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      className={`relative w-full h-full cursor-grab active:cursor-grabbing ${className}`}
      aria-label="Interactive 3D cortical neural network visualization"
    />
  );
};
