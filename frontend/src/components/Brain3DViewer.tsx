import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { Activity, Radio, Cpu, Sparkles } from 'lucide-react';

export const Brain3DViewer: React.FC = () => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const width = container.clientWidth || 550;
    const height = container.clientHeight || 550;

    // 1. Scene, Camera, Renderer
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 1000);
    camera.position.z = 210;
    camera.position.y = 15;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.2;
    container.appendChild(renderer.domElement);

    // 2. Procedural Anatomical Brain Cortex Particles & Synapses
    // We create dual cerebral hemispheres with realistic cranial shape (frontal lobe anterior, occipital posterior)
    const brainGroup = new THREE.Group();
    scene.add(brainGroup);

    const particleCount = 1400;
    const positions = new Float32Array(particleCount * 3);
    const colors = new Float32Array(particleCount * 3);
    const nodes: THREE.Vector3[] = [];

    const tealColor = new THREE.Color('#FF168B');
    const cyanColor = new THREE.Color('#00D9F5');
    const blueColor = new THREE.Color('#269BFF');
    const deepBlueColor = new THREE.Color('#40566F');

    let pIdx = 0;
    for (let i = 0; i < particleCount; i++) {
      // Hemisphere selection: -1 for left, +1 for right
      const side = Math.random() > 0.5 ? 1 : -1;

      // Spherical coordinates with cranial deformation
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);

      // Anatomical brain dimensions (ellipsoid stretched anterior-posterior, flattened bottom)
      const rX = 42 * (0.85 + 0.3 * Math.sin(phi * 2));
      const rY = 46 * (0.9 + 0.2 * Math.cos(theta * 3));
      const rZ = 58 * (0.88 + 0.2 * Math.sin(phi * 3));

      // Sulci and gyri surface perturbations (wrinkles)
      const gyri =
        Math.sin(phi * 14) * Math.cos(theta * 12) * 4.5 +
        Math.sin(phi * 8) * Math.sin(theta * 6) * 3.0;

      let x = side * (Math.abs(Math.sin(phi) * Math.cos(theta)) * rX + 4.5 + gyri * 0.4);
      let y = Math.cos(phi) * rY + gyri * 0.5;
      let z = Math.sin(phi) * Math.sin(theta) * rZ + gyri * 0.6;

      // Flatten bottom (temporal & cerebellum region)
      if (y < -15) {
        y *= 0.85;
      }

      positions[pIdx] = x;
      positions[pIdx + 1] = y;
      positions[pIdx + 2] = z;

      nodes.push(new THREE.Vector3(x, y, z));

      // Color gradient from frontal to occipital & deep cortex
      const mixRatio = Math.sin(z * 0.04) * 0.5 + 0.5;
      const c = new THREE.Color().lerpColors(tealColor, cyanColor, mixRatio);
      if (Math.abs(x) < 12) {
        c.lerp(deepBlueColor, 0.4);
      }

      colors[pIdx] = c.r;
      colors[pIdx + 1] = c.g;
      colors[pIdx + 2] = c.b;

      pIdx += 3;
    }

    // Cortical Nodes Geometry
    const particlesGeometry = new THREE.BufferGeometry();
    particlesGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    particlesGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));

    const particlesMaterial = new THREE.PointsMaterial({
      size: 2.8,
      vertexColors: true,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
    });

    const particlesMesh = new THREE.Points(particlesGeometry, particlesMaterial);
    brainGroup.add(particlesMesh);

    // 3. Synaptic Neural Connections (Lines between nearby nodes)
    const linePositions: number[] = [];
    const lineColors: number[] = [];
    const maxDistance = 14;

    for (let i = 0; i < nodes.length; i += 2) {
      let connections = 0;
      for (let j = i + 1; j < nodes.length; j += 2) {
        const d = nodes[i].distanceTo(nodes[j]);
        if (d < maxDistance && connections < 3) {
          linePositions.push(nodes[i].x, nodes[i].y, nodes[i].z);
          linePositions.push(nodes[j].x, nodes[j].y, nodes[j].z);

          lineColors.push(tealColor.r * 0.6, tealColor.g * 0.6, tealColor.b * 0.6);
          lineColors.push(cyanColor.r * 0.6, cyanColor.g * 0.6, cyanColor.b * 0.6);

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
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
    });

    const linesMesh = new THREE.LineSegments(linesGeometry, linesMaterial);
    brainGroup.add(linesMesh);

    // 4. Action Potential Pulses (Glow particles that travel along pathways)
    const pulseCount = 35;
    const pulsePositions = new Float32Array(pulseCount * 3);
    const pulseTargets: { current: THREE.Vector3; target: THREE.Vector3; progress: number }[] = [];

    for (let i = 0; i < pulseCount; i++) {
      const startNode = nodes[Math.floor(Math.random() * nodes.length)];
      const endNode = nodes[Math.floor(Math.random() * nodes.length)];
      pulsePositions[i * 3] = startNode.x;
      pulsePositions[i * 3 + 1] = startNode.y;
      pulsePositions[i * 3 + 2] = startNode.z;
      pulseTargets.push({ current: startNode.clone(), target: endNode, progress: Math.random() });
    }

    const pulseGeometry = new THREE.BufferGeometry();
    pulseGeometry.setAttribute('position', new THREE.BufferAttribute(pulsePositions, 3));

    const pulseMaterial = new THREE.PointsMaterial({
      size: 4.5,
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
    });

    const pulseMesh = new THREE.Points(pulseGeometry, pulseMaterial);
    brainGroup.add(pulseMesh);

    // 5. Surrounding Ambient Holographic EEG Orbital Rings
    const ringGeometry = new THREE.RingGeometry(78, 80, 64);
    const ringMaterial = new THREE.MeshBasicMaterial({
      color: 0xc77b61,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.18,
    });
    const ringMesh1 = new THREE.Mesh(ringGeometry, ringMaterial);
    ringMesh1.rotation.x = Math.PI * 0.55;
    brainGroup.add(ringMesh1);

    const ringMesh2 = new THREE.Mesh(new THREE.RingGeometry(88, 89.5, 64), ringMaterial);
    ringMesh2.rotation.x = Math.PI * 0.42;
    ringMesh2.rotation.y = Math.PI * 0.2;
    brainGroup.add(ringMesh2);

    // Mouse Parallax Interaction
    let targetRotationX = 0;
    let targetRotationY = 0;

    const handleMouseMove = (event: MouseEvent) => {
      const rect = container.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      targetRotationY = x * 0.8;
      targetRotationX = y * 0.6;
      setMousePos({ x: Math.round(x * 100), y: Math.round(y * 100) });
    };

    window.addEventListener('mousemove', handleMouseMove);

    // 6. Animation Loop
    let clock = new THREE.Clock();
    let animId: number;

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Continuous subtle idle rotation & gentle floating oscillation
      brainGroup.rotation.y += 0.0035;
      brainGroup.position.y = Math.sin(elapsedTime * 1.5) * 4.0;

      // Mouse parallax easing
      brainGroup.rotation.y += (targetRotationY - brainGroup.rotation.y * 0.3) * 0.04;
      brainGroup.rotation.x += (targetRotationX - brainGroup.rotation.x * 0.3) * 0.04;

      ringMesh1.rotation.z = elapsedTime * 0.12;
      ringMesh2.rotation.z = -elapsedTime * 0.08;

      // Update travelling action potential pulses
      const posAttr = pulseGeometry.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < pulseCount; i++) {
        const pt = pulseTargets[i];
        pt.progress += 0.015;
        if (pt.progress >= 1.0) {
          pt.progress = 0;
          pt.current.copy(pt.target);
          pt.target = nodes[Math.floor(Math.random() * nodes.length)];
        }
        const curX = pt.current.x + (pt.target.x - pt.current.x) * pt.progress;
        const curY = pt.current.y + (pt.target.y - pt.current.y) * pt.progress;
        const curZ = pt.current.z + (pt.target.z - pt.current.z) * pt.progress;

        posAttr.setXYZ(i, curX, curY, curZ);
      }
      posAttr.needsUpdate = true;

      renderer.render(scene, camera);
    };

    animate();

    // Resize Handler
    const handleResize = () => {
      if (!container) return;
      const newWidth = container.clientWidth;
      const newHeight = container.clientHeight;
      camera.aspect = newWidth / newHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(newWidth, newHeight);
    };

    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
      if (container && renderer.domElement) {
        container.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  return (
    <div className="relative w-full aspect-square max-w-[560px] flex items-center justify-center select-none">
      {/* Background Volumetric Glows */}
      <div className="absolute inset-0 bg-radial from-teal-500/15 via-sky-500/5 to-transparent rounded-full blur-3xl pointer-events-none" />

      {/* 3D WebGL Canvas Container */}
      <div ref={mountRef} className="w-full h-full relative z-10 cursor-grab active:cursor-grabbing" />

      {/* Floating Integrated HUD Panels around 3D Brain */}
      
      {/* HUD 1: Top-Right Signal Monitor Card */}
      <div className="absolute top-6 right-2 sm:right-6 z-20 bg-[#FFFFFF]/90 backdrop-blur-md border border-[#C9E7FF] rounded-xl p-3 shadow-2xl text-left max-w-[190px] animate-in fade-in duration-300">
        <div className="flex items-center justify-between text-[10px] text-[#FF168B] font-bold uppercase tracking-wider mb-1">
          <span className="flex items-center gap-1.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF168B] animate-pulse" />
            Lead Fp1-Cz
          </span>
          <span className="font-mono text-[#40566F]">10.2 Hz</span>
        </div>
        <div className="text-xs font-extrabold text-[#0B2038] font-['Plus_Jakarta_Sans']">
          Alpha Spindle Active
        </div>
        {/* Animated mini-waveform SVG */}
        <div className="h-6 w-full mt-1.5 overflow-hidden">
          <svg className="w-full h-full" viewBox="0 0 100 24" fill="none">
            <path
              d="M0 12 Q 10 2, 20 12 T 40 12 T 60 4 T 80 20 T 100 12"
              stroke="#FF168B"
              strokeWidth="1.8"
            />
          </svg>
        </div>
        <div className="text-[10px] text-[#40566F] mt-1 flex justify-between font-mono">
          <span>Amp: ±34µV</span>
          <span>SNR: 24dB</span>
        </div>
      </div>

      {/* HUD 2: Bottom-Left Cortical Synchronization Card */}
      <div className="absolute bottom-8 left-2 sm:left-4 z-20 bg-[#FFFFFF]/90 backdrop-blur-md border border-[#C9E7FF] rounded-xl p-3 shadow-2xl text-left max-w-[200px]">
        <div className="flex items-center gap-2 mb-1">
          <Cpu className="w-3.5 h-3.5 text-[#00D9F5]" />
          <span className="text-[10px] font-bold text-[#40566F] uppercase tracking-wider">
            Neural Sync Index
          </span>
        </div>
        <div className="text-xl font-extrabold text-[#0B2038] font-['Plus_Jakarta_Sans'] flex items-baseline gap-1.5">
          <span>94.8%</span>
          <span className="text-[10px] text-[#FF168B] font-semibold">Normative</span>
        </div>
        <div className="w-full bg-[#C9E7FF] h-1.5 rounded-full mt-1.5 overflow-hidden">
          <div className="bg-gradient-to-r from-[#FF168B] to-[#269BFF] h-full w-[94.8%] rounded-full" />
        </div>
        <div className="text-[10px] text-[#40566F] mt-1 font-mono">
          Montage: 10-20 Standard
        </div>
      </div>

      {/* HUD 3: Top-Left Minimal Frequency Chip */}
      <div className="absolute top-12 left-4 z-20 hidden sm:flex items-center gap-2 bg-[#FFFFFF]/90 backdrop-blur-md border border-[#C9E7FF] rounded-full px-3 py-1 shadow-lg text-[11px] font-semibold text-[#0B2038]">
        <Activity className="w-3.5 h-3.5 text-[#FF168B] animate-pulse" />
        <span>Rhythm: 0.5–45 Hz Notch 50Hz</span>
      </div>
    </div>
  );
};
