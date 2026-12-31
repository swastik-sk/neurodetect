import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

export const ArtisticBrainVisual: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 580;
    const height = container.clientHeight || 580;

    // 1. Scene setup with warm ivory ambient fog
    const scene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 1000);
    camera.position.set(0, 10, 240);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    container.appendChild(renderer.domElement);

    // 2. Controlled Natural Lighting (Editorial Gallery Lighting)
    // Soft warm ambient fill
    const ambientLight = new THREE.AmbientLight(0xf7f3ea, 1.4);
    scene.add(ambientLight);

    // Top-left soft directional gallery key light
    const keyLight = new THREE.DirectionalLight(0xfffcf6, 1.6);
    keyLight.position.set(120, 160, 100);
    scene.add(keyLight);

    // Soft dusty-rose bounce light from the opposite lower angle
    const bounceLight = new THREE.DirectionalLight(0xd9a69a, 0.7);
    bounceLight.position.set(-100, -80, -60);
    scene.add(bounceLight);

    // 3. Sculptural Translucent Brain Geometry
    // We construct bilateral cerebral hemispheres with organic sulci & gyri
    const brainSculptureGroup = new THREE.Group();
    scene.add(brainSculptureGroup);

    // Color palette: Light warm grey, dusty rose, muted terracotta
    const stoneColor = new THREE.Color('#DED5C9');
    const sageColor = new THREE.Color('#D9A69A');
    const deepSageColor = new THREE.Color('#C77B61');

    // Create anatomical node lattice
    const particleCount = 1800;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const nodes: THREE.Vector3[] = [];

    let pIdx = 0;
    for (let i = 0; i < particleCount; i++) {
      const side = Math.random() > 0.5 ? 1 : -1;
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);

      // Anatomical cerebral proportions
      const rX = 42 * (0.85 + 0.28 * Math.sin(phi * 2));
      const rY = 48 * (0.92 + 0.18 * Math.cos(theta * 3));
      const rZ = 58 * (0.9 + 0.18 * Math.sin(phi * 3));

      // Natural gyral convolutions
      const sulci =
        Math.sin(phi * 12) * Math.cos(theta * 10) * 3.8 +
        Math.sin(phi * 7) * Math.sin(theta * 5) * 2.4;

      let x = side * (Math.abs(Math.sin(phi) * Math.cos(theta)) * rX + 4.0 + sulci * 0.35);
      let y = Math.cos(phi) * rY + sulci * 0.4;
      let z = Math.sin(phi) * Math.sin(theta) * rZ + sulci * 0.5;

      // Temporal/cerebellar attenuation
      if (y < -14) {
        y *= 0.86;
      }

      positions[pIdx] = x;
      positions[pIdx + 1] = y;
      positions[pIdx + 2] = z;

      const vec = new THREE.Vector3(x, y, z);
      nodes.push(vec);

      // Subtle natural tone variation (pale stone transitioning to muted sage)
      const gradRatio = (y + 40) / 80;
      const c = new THREE.Color().lerpColors(stoneColor, sageColor, gradRatio * 0.7);

      // Medial fissure shade
      if (Math.abs(x) < 10) {
        c.lerp(deepSageColor, 0.4);
      }

      colors[pIdx] = c.r;
      colors[pIdx + 1] = c.g;
      colors[pIdx + 2] = c.b;

      pIdx += 3;
    }

    // A. Architectural Stippling / Cortical Particles
    const particlesGeometry = new THREE.BufferGeometry();
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particlesMaterial = new THREE.PointsMaterial({
      size: 2.4,
      vertexColors: true,
      transparent: true,
      opacity: 0.85,
    });

    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    brainSculptureGroup.add(particlesMesh);

    // B. Delicate Structural Filaments (Thin Scientific Drawing Lines)
    const linePositions: number[] = [];
    const lineColors: number[] = [];
    const maxLinkDist = 13.5;

    for (let i = 0; i < nodes.length; i += 2) {
      let connections = 0;
      for (let j = i + 1; j < nodes.length; j += 2) {
        const dist = nodes[i].distanceTo(nodes[j]);
        if (dist < maxLinkDist && connections < 3) {
          linePositions.push(nodes[i].x, nodes[i].y, nodes[i].z);
          linePositions.push(nodes[j].x, nodes[j].y, nodes[j].z);

          // Subtle muted sage lines
          lineColors.push(sageColor.r * 0.7, sageColor.g * 0.7, sageColor.b * 0.7);
          lineColors.push(stoneColor.r * 0.8, stoneColor.g * 0.8, stoneColor.b * 0.8);
          connections++;
        }
      }
    }

    const linesGeometry = new THREE.BufferGeometry();
    linesGeometry.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
    linesGeometry.setAttribute('color', new THREE.Float32BufferAttribute(lineColors, 3));

    const linesMaterial = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.22,
    });

    const linesMesh = new THREE.LineSegments(linesGeometry, linesMaterial);
    brainSculptureGroup.add(linesMesh);

    // C. Subtle Organic Neural Pulses (Non-neon, soft natural illumination)
    const signalCount = 20;
    const signalPositions = new Float32Array(signalCount * 3);
    const signalPaths: { start: THREE.Vector3; end: THREE.Vector3; t: number }[] = [];

    for (let i = 0; i < signalCount; i++) {
      const start = nodes[Math.floor(Math.random() * nodes.length)];
      const end = nodes[Math.floor(Math.random() * nodes.length)];
      signalPositions[i * 3] = start.x;
      signalPositions[i * 3 + 1] = start.y;
      signalPositions[i * 3 + 2] = start.z;
      signalPaths.push({ start, end, t: Math.random() });
    }

    const signalGeometry = new THREE.BufferGeometry();
    signalGeometry.setAttribute('position', new THREE.BufferAttribute(signalPositions, 3));

    const signalMaterial = new THREE.PointsMaterial({
      size: 3.5,
      color: 0xc77b61, // Muted terracotta
      transparent: true,
      opacity: 0.75,
    });

    const signalMesh = new THREE.Points(signalGeometry, signalMaterial);
    brainSculptureGroup.add(signalMesh);

    // 4. Subtle Ambient Base Halo (Soft scientific compass ring)
    const compassGeometry = new THREE.RingGeometry(76, 76.8, 80);
    const compassMaterial = new THREE.MeshBasicMaterial({
      color: 0xd9a69a,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.12,
    });
    const compassMesh = new THREE.Mesh(compassGeometry, compassMaterial);
    compassMesh.rotation.x = Math.PI * 0.52;
    brainSculptureGroup.add(compassMesh);

    // Subtle natural shadow plane beneath
    const shadowGeo = new THREE.PlaneGeometry(160, 160);
    const shadowMat = new THREE.MeshBasicMaterial({
      color: 0xeae2d5,
      transparent: true,
      opacity: 0.45,
    });
    const shadowPlane = new THREE.Mesh(shadowGeo, shadowMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -68;
    brainSculptureGroup.add(shadowPlane);

    // Mouse Interaction Easing
    let targetRotX = 0;
    let targetRotY = 0;

    const onMouseMove = (e: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = (e.clientX - rect.left) / rect.width - 0.5;
      const ny = (e.clientY - rect.top) / rect.height - 0.5;
      targetRotY = nx * 0.45;
      targetRotX = ny * 0.35;
    };

    window.addEventListener('mousemove', onMouseMove);

    // 5. Animation Loop
    let clock = new THREE.Clock();
    let frameId: number;

    const animate = () => {
      frameId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();

      // Very slow, deliberate sculptural rotation
      brainSculptureGroup.rotation.y += 0.0018;
      brainSculptureGroup.position.y = Math.sin(elapsed * 0.8) * 2.8;

      // Smooth mouse parallax easing
      brainSculptureGroup.rotation.y += (targetRotY - brainSculptureGroup.rotation.y * 0.15) * 0.03;
      brainSculptureGroup.rotation.x += (targetRotX - brainSculptureGroup.rotation.x * 0.15) * 0.03;

      compassMesh.rotation.z = elapsed * 0.04;

      // Update gentle organic signal flow
      const posAttr = signalGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < signalCount; i++) {
        const sp = signalPaths[i];
        sp.t += 0.008;
        if (sp.t >= 1.0) {
          sp.t = 0;
          sp.start = sp.end;
          sp.end = nodes[Math.floor(Math.random() * nodes.length)];
        }
        const curX = sp.start.x + (sp.end.x - sp.start.x) * sp.t;
        const curY = sp.start.y + (sp.end.y - sp.start.y) * sp.t;
        const curZ = sp.start.z + (sp.end.z - sp.start.z) * sp.t;

        posAttr.setXYZ(i, curX, curY, curZ);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    const onResize = () => {
      if (!container) return;
      const nw = container.clientWidth;
      const nh = container.clientHeight;
      camera.aspect = nw / nh;
      camera.updateProjectionMatrix();
      renderer.setSize(nw, nh);
    };

    window.addEventListener('resize', onResize);

    return () => {
      cancelAnimationFrame(frameId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('resize', onResize);
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full aspect-square max-w-[580px] flex items-center justify-center select-none">
      {/* Soft Ambient Shadow at Base */}
      <div className="absolute bottom-6 w-3/4 h-16 bg-[#DED5C9]/60 rounded-full blur-2xl pointer-events-none" />

      {/* 3D WebGL Canvas */}
      <div ref={mountRef} className="w-full h-full relative z-10 cursor-grab active:cursor-grabbing" />

      {/* Understated Editorial Caption Tag */}
      <div className="absolute bottom-2 right-4 z-20 text-[10px] font-mono tracking-widest text-[#C77B61] uppercase opacity-75">
        Fig. 01 — Bilateral Cortical Lattice
      </div>
    </div>
  );
};
