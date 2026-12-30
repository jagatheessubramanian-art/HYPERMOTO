import React, { useRef, useEffect, useState, useMemo } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls, ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import { BikeModel } from './BikeModel';

const CAMERA_TARGETS = {
  showroom: { pos: [4.65, 1.85, 1.35], target: [0, 1.05, 0] },
  cockpit: { pos: [0.0, 2.75, 2.0], target: [0, 1.9, -0.25] },
  engine: { pos: [2.35, 1.55, 0.25], target: [0, 1.2, 0] },
  brakes: { pos: [1.9, 1.2, 2.4], target: [0, 0.95, 1.35] },
  exhaust: { pos: [-2.2, 1.45, -2.25], target: [0, 1.05, -1.15] }
};

const ENVIRONMENT_COLORS = {
  studio: { main: '#38bdf8', glow: '#7dd3fc', bg: '#050a12' },
  neon: { main: '#00f3ff', glow: '#c084fc', bg: '#060612' },
  sunset: { main: '#fb923c', glow: '#fde047', bg: '#110806' },
  stealth: { main: '#94a3b8', glow: '#e2e8f0', bg: '#06090e' }
};

// Procedural HUD texture for curved holographic telemetry panels
function createHudTexture(colorHex) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  // Subtle top & bottom borders
  ctx.strokeStyle = colorHex;
  ctx.lineWidth = 2;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(16, 18);
  ctx.lineTo(496, 18);
  ctx.moveTo(16, 142);
  ctx.lineTo(496, 142);
  ctx.stroke();

  // Technical telemetry bars & ticks
  ctx.fillStyle = colorHex;
  for (let i = 0; i < 6; i++) {
    ctx.globalAlpha = 0.2 + (i % 3) * 0.14;
    ctx.fillRect(34, 38 + i * 16, 90 + ((i * 53) % 120), 4);
  }

  for (let x = 280; x < 480; x += 14) {
    const h = 14 + ((x * 7) % 42);
    ctx.globalAlpha = 0.35;
    ctx.fillRect(x, 120 - h, 6, h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

// Multi-tier futuristic glowing pedestal + 8 spotlights + central projection beam
function HologramPedestal({ mainColor, glowColor, xrayMode = false }) {
  const beamMat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: {
          uColor: { value: new THREE.Color(mainColor) },
          uOpacity: { value: 0.48 }
        },
        vertexShader: /* glsl */ `
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            vUv = uv;
            vec4 worldPos = modelMatrix * vec4(position, 1.0);
            vNormal = normalize(mat3(modelMatrix) * normal);
            vViewDir = normalize(cameraPosition - worldPos.xyz);
            gl_Position = projectionMatrix * viewMatrix * worldPos;
          }
        `,
        fragmentShader: /* glsl */ `
          uniform vec3 uColor;
          uniform float uOpacity;
          varying vec2 vUv;
          varying vec3 vNormal;
          varying vec3 vViewDir;
          void main() {
            float verticalFade = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.18, vUv.y);
            float edge = pow(abs(dot(normalize(vNormal), normalize(vViewDir))), 0.9);
            float rays = 0.78 + 0.22 * sin(vUv.x * 62.8318);
            float alpha = verticalFade * edge * rays * uOpacity;
            gl_FragColor = vec4(uColor, alpha);
          }
        `,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide
      }),
    []
  );

  useEffect(() => {
    beamMat.uniforms.uColor.value.set(mainColor);
    beamMat.uniforms.uOpacity.value = xrayMode ? 0.5 : 0.18;
  }, [mainColor, xrayMode, beamMat]);

  useEffect(() => () => beamMat.dispose(), [beamMat]);

  const spotAngles = useMemo(
    () => Array.from({ length: 8 }, (_, i) => (i / 8) * Math.PI * 2),
    []
  );

  return (
    <group position={[0, 0, 0]}>
      {/* Dark reflective showroom floor */}
      <mesh position={[0, -0.02, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[60, 60]} />
        <meshStandardMaterial color="#070d16" roughness={0.22} metalness={0.85} />
      </mesh>

      {/* Tier 1: Outer circular metallic base */}
      <mesh position={[0, 0.04, 0]} receiveShadow>
        <cylinderGeometry args={[3.15, 3.35, 0.1, 72]} />
        <meshStandardMaterial color="#101826" metalness={0.88} roughness={0.24} />
      </mesh>
      <mesh position={[0, 0.085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[3.16, 0.032, 16, 96]} />
        <meshBasicMaterial color={mainColor} toneMapped={false} />
      </mesh>

      {/* Tier 2: Mid spotlight ring deck */}
      <mesh position={[0, 0.14, 0]} receiveShadow>
        <cylinderGeometry args={[2.38, 2.6, 0.12, 72]} />
        <meshStandardMaterial color="#162133" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.38, 0.026, 16, 96]} />
        <meshBasicMaterial color={glowColor} toneMapped={false} />
      </mesh>

      {/* Tier 3: Inner emitter deck */}
      <mesh position={[0, 0.23, 0]}>
        <cylinderGeometry args={[1.55, 1.72, 0.08, 64]} />
        <meshStandardMaterial color="#0d1522" metalness={0.92} roughness={0.18} />
      </mesh>
      <mesh position={[0, 0.275, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.54, 0.02, 16, 80]} />
        <meshBasicMaterial color={mainColor} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.275, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.18, 0.012, 12, 72]} />
        <meshBasicMaterial color={glowColor} transparent opacity={0.7} />
      </mesh>

      {/* Central bright cyan holographic projector core */}
      <mesh position={[0, 0.28, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.62, 48]} />
        <meshBasicMaterial color="#e0fbff" toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.282, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.58, 0.88, 48]} />
        <meshBasicMaterial
          color={mainColor}
          transparent
          opacity={0.55}
          blending={THREE.AdditiveBlending}
          depthWrite={false}
        />
      </mesh>

      {/* Central upward volumetric projection beam */}
      <mesh position={[0, 1.25, 0]} material={beamMat}>
        <cylinderGeometry args={[1.85, 0.56, 2.0, 48, 1, true]} />
      </mesh>

      {/* 8 angled projector spotlights casting upward cyan cones */}
      {spotAngles.map((angle, idx) => {
        const radius = 2.08;
        const x = Math.cos(angle) * radius;
        const z = Math.sin(angle) * radius;
        return (
          <group key={idx} position={[x, 0.26, z]} rotation={[0, -angle, 0]}>
            {/* Projector housing */}
            <mesh position={[0, 0.04, 0]} rotation={[0, 0, 0.48]}>
              <cylinderGeometry args={[0.11, 0.14, 0.22, 16]} />
              <meshStandardMaterial color="#1f2d42" metalness={0.85} roughness={0.25} />
            </mesh>
            {/* Glowing cyan lens */}
            <mesh position={[-0.07, 0.14, 0]} rotation={[0, 0, 0.48]}>
              <cylinderGeometry args={[0.09, 0.09, 0.02, 16]} />
              <meshBasicMaterial color="#d8fbff" toneMapped={false} />
            </mesh>
            {/* Upward volumetric spotlight cone aimed inward */}
            <mesh position={[-0.58, 0.92, 0]} rotation={[0, 0, 0.55]} material={beamMat}>
              <cylinderGeometry args={[0.42, 0.08, 1.85, 20, 1, true]} />
            </mesh>
          </group>
        );
      })}
    </group>
  );
}

// Rotating translucent orbital rings & curved HUD telemetry panels around bike
function HologramRings({ mainColor }) {
  const outerGroupRef = useRef();
  const innerGroupRef = useRef();

  const hudTex = useMemo(() => createHudTexture(mainColor), [mainColor]);
  useEffect(() => () => hudTex.dispose(), [hudTex]);

  useFrame((_, delta) => {
    if (outerGroupRef.current) outerGroupRef.current.rotation.y += delta * 0.12;
    if (innerGroupRef.current) innerGroupRef.current.rotation.y -= delta * 0.18;
  });

  return (
    <group position={[0, 1.62, 0]}>
      {/* Thin orbital ring 1 */}
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[2.52, 0.008, 8, 96]} />
        <meshBasicMaterial color={mainColor} transparent opacity={0.45} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>
      {/* Thin tilted orbital ring 2 */}
      <mesh rotation={[Math.PI / 2 - 0.14, 0.08, 0]}>
        <torusGeometry args={[2.35, 0.006, 8, 96]} />
        <meshBasicMaterial color={mainColor} transparent opacity={0.32} blending={THREE.AdditiveBlending} depthWrite={false} />
      </mesh>

      {/* Slowly rotating curved HUD arc panels */}
      <group ref={outerGroupRef}>
        <mesh position={[0, 0.18, 0]}>
          <cylinderGeometry args={[2.46, 2.46, 0.68, 40, 1, true, 0.25, 1.2]} />
          <meshBasicMaterial
            map={hudTex}
            color={mainColor}
            transparent
            opacity={0.48}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
        <mesh position={[0, -0.15, 0]}>
          <cylinderGeometry args={[2.46, 2.46, 0.62, 40, 1, true, 3.4, 1.3]} />
          <meshBasicMaterial
            map={hudTex}
            color={mainColor}
            transparent
            opacity={0.42}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>

      <group ref={innerGroupRef}>
        <mesh position={[0, 0.36, 0]}>
          <cylinderGeometry args={[2.22, 2.22, 0.38, 32, 1, true, 1.8, 0.95]} />
          <meshBasicMaterial
            map={hudTex}
            color={mainColor}
            transparent
            opacity={0.32}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            depthWrite={false}
          />
        </mesh>
      </group>
    </group>
  );
}

// Floating glowing cyan energy particles drifting upward
function HologramParticles({ mainColor }) {
  const pointsRef = useRef();
  const count = 140;

  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const r = 0.4 + Math.random() * 2.1;
      const theta = Math.random() * Math.PI * 2;
      arr[i * 3] = Math.cos(theta) * r;
      arr[i * 3 + 1] = 0.35 + Math.random() * 2.55;
      arr[i * 3 + 2] = Math.sin(theta) * r;
    }
    return arr;
  }, []);

  useFrame((_, delta) => {
    if (!pointsRef.current) return;
    const pos = pointsRef.current.geometry.attributes.position;
    for (let i = 0; i < count; i++) {
      let y = pos.getY(i) + delta * (0.18 + (i % 5) * 0.04);
      if (y > 2.95) y = 0.35;
      pos.setY(i, y);
    }
    pos.needsUpdate = true;
    pointsRef.current.rotation.y += delta * 0.04;
  });

  return (
    <points ref={pointsRef}>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={count}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        color={mainColor}
        size={0.04}
        transparent
        opacity={0.8}
        blending={THREE.AdditiveBlending}
        depthWrite={false}
      />
    </points>
  );
}

// Smooth 360° camera position controller (auto-adapts framing for mobile portrait & laptop)
function CameraRig({ viewMode, onFirstInteract }) {
  const controlsRef = useRef();
  const { size } = useThree();
  const [isIdle, setIsIdle] = useState(true);
  const idleTimerRef = useRef(null);
  const interactedRef = useRef(false);
  const isTransitioningRef = useRef(false);
  const desiredPosRef = useRef(new THREE.Vector3(...CAMERA_TARGETS.showroom.pos));
  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_TARGETS.showroom.target));

  useEffect(() => {
    const config = CAMERA_TARGETS[viewMode] || CAMERA_TARGETS.showroom;
    const isPortrait = size.width < size.height;
    const isCompact = size.width <= 768;

    const basePos = new THREE.Vector3(...config.pos);
    const baseTarget = new THREE.Vector3(...config.target);

    if (viewMode === 'showroom' && isPortrait) {
      // Frame the bike clearly inside the upper ~50% of the mobile screen above the bottom sheet
      const aspect = Math.max(size.width / size.height, 0.45);
      const distScale = Math.min(2.1, Math.max(1.55, 1.18 / aspect));
      basePos.sub(baseTarget).multiplyScalar(distScale).add(baseTarget);
      // Lower target Y shifts the bike upward into the upper half of the viewport
      baseTarget.y = 0.05;
    } else if (viewMode === 'showroom' && isCompact) {
      basePos.sub(baseTarget).multiplyScalar(1.25).add(baseTarget);
      baseTarget.y = 0.7;
    }

    desiredPosRef.current.copy(basePos);
    desiredTargetRef.current.copy(baseTarget);
    isTransitioningRef.current = true;
    setIsIdle(viewMode === 'showroom');
  }, [viewMode, size.width, size.height]);

  useEffect(() => {
    return () => {
      if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    };
  }, []);

  useFrame((_, delta) => {
    if (!controlsRef.current || !isTransitioningRef.current) return;
    const step = 1 - Math.exp(-delta * 5);
    controlsRef.current.object.position.lerp(desiredPosRef.current, step);
    controlsRef.current.target.lerp(desiredTargetRef.current, step);
    controlsRef.current.update();

    if (
      controlsRef.current.object.position.distanceTo(desiredPosRef.current) < 0.03 &&
      controlsRef.current.target.distanceTo(desiredTargetRef.current) < 0.03
    ) {
      isTransitioningRef.current = false;
    }
  });

  const handleInteractionStart = () => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      if (onFirstInteract) onFirstInteract();
    }
    isTransitioningRef.current = false;
    setIsIdle(false);
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
  };

  const handleInteractionEnd = () => {
    if (idleTimerRef.current) clearTimeout(idleTimerRef.current);
    idleTimerRef.current = setTimeout(() => {
      if (viewMode === 'showroom') setIsIdle(true);
    }, 5000);
  };

  return (
    <OrbitControls
      ref={controlsRef}
      enablePan={false}
      enableZoom
      enableRotate
      enableDamping
      minDistance={1.8}
      maxDistance={14}
      maxPolarAngle={Math.PI / 2 - 0.04}
      minPolarAngle={0.18}
      dampingFactor={0.06}
      autoRotate={isIdle && viewMode === 'showroom'}
      autoRotateSpeed={0.6}
      onStart={handleInteractionStart}
      onEnd={handleInteractionEnd}
    />
  );
}

export function ShowroomStage({
  primaryColor,
  finish,
  wheelFinish,
  exhaustStyle,
  carbonPkg,
  xrayMode = false,
  rpm,
  isRevving,
  activeHotspot,
  onSelectHotspot,
  showHotspots = true,
  environmentMode = 'studio',
  viewMode = 'showroom',
  onFirstInteract
}) {
  const isMobile = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return window.matchMedia?.('(max-width: 768px)').matches || window.matchMedia?.('(pointer: coarse)').matches;
  }, []);

  const basePalette = ENVIRONMENT_COLORS[environmentMode] || ENVIRONMENT_COLORS.studio;
  const activeMain = primaryColor || basePalette.main;
  const activeGlow = useMemo(() => {
    try {
      return `#${new THREE.Color(activeMain).lerp(new THREE.Color('#ffffff'), 0.45).getHexString()}`;
    } catch {
      return basePalette.glow;
    }
  }, [activeMain, basePalette.glow]);
  const palette = {
    main: activeMain,
    glow: activeGlow,
    bg: basePalette.bg
  };

  return (
    <div className="showroom-canvas-container">
      <Canvas
        shadows={false}
        dpr={isMobile ? [1, 1.25] : [1, 1.75]}
        performance={{ min: 0.5 }}
        camera={{ position: CAMERA_TARGETS.showroom.pos, fov: 38 }}
        gl={{
          antialias: !isMobile,
          powerPreference: 'high-performance',
          toneMapping: THREE.ACESFilmicToneMapping,
          toneMappingExposure: 1.2
        }}
        onCreated={({ gl }) => {
          gl.domElement.addEventListener('webglcontextlost', (e) => {
            e.preventDefault();
          });
        }}
      >
        <color attach="background" args={[palette.bg]} />
        <fog attach="fog" args={[palette.bg, 8, 22]} />

        {/* Offline procedural studio reflection rig (baked once with frames={1}) */}
        <Environment resolution={isMobile ? 128 : 256} frames={1}>
          <Lightformer form="rect" intensity={3.2} position={[0, 8, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[14, 14, 1]} color="#f8fafc" />
          <Lightformer form="rect" intensity={2.6} position={[7, 4, 5]} rotation={[0, -Math.PI / 3, 0]} scale={[8, 4, 1]} color={xrayMode ? palette.main : '#e0f2fe'} />
          <Lightformer form="rect" intensity={1.9} position={[-7, 4, -5]} rotation={[0, Math.PI / 1.5, 0]} scale={[8, 4, 1]} color={xrayMode ? palette.glow : '#cbd5e1'} />
          <Lightformer form="ring" intensity={1.2} position={[0, 2, 7]} scale={5} color="#ffffff" />
        </Environment>

        {/* Lighting */}
        <ambientLight intensity={xrayMode ? 0.45 : 0.72} color={xrayMode ? palette.glow : '#f1f5f9'} />
        <directionalLight position={[5, 8, 5]} intensity={xrayMode ? 1.4 : 2.3} color="#ffffff" />
        <directionalLight position={[-5, 4, -4]} intensity={xrayMode ? 0.5 : 1.0} color="#cbd5e1" />
        <pointLight position={[0, 0.85, 0]} intensity={xrayMode ? 4.0 : 2.0} distance={7} color={palette.main} />
        <pointLight position={[0, 2.2, 0]} intensity={xrayMode ? 2.2 : 1.2} distance={6} color={palette.glow} />

        {/* Futuristic Multi-Tier Pedestal + Spotlights + Beams */}
        <HologramPedestal mainColor={palette.main} glowColor={palette.glow} xrayMode={xrayMode} />

        {/* Rotating Curved HUD Telemetry Arcs & Orbital Rings (vivid in X-ray mode) */}
        {xrayMode && <HologramRings mainColor={palette.main} />}

        {/* Floating Holographic Energy Particles (vivid in X-ray mode) */}
        {xrayMode && <HologramParticles mainColor={palette.glow} />}

        {/* 3D Motorcycle (Solid paint default / X-ray hologram toggle) */}
        <BikeModel
          primaryColor={primaryColor}
          holoColor={palette.main}
          finish={finish}
          wheelFinish={wheelFinish}
          exhaustStyle={exhaustStyle}
          carbonPkg={carbonPkg}
          xrayMode={xrayMode}
          rpm={rpm}
          isRevving={isRevving}
          activeHotspot={activeHotspot}
          onSelectHotspot={onSelectHotspot}
          showHotspots={showHotspots}
        />

        {/* Baked once (frames={1}) soft contact shadow — zero per-frame GPU cost */}
        <ContactShadows
          position={[0, 0.281, 0]}
          opacity={xrayMode ? 0.35 : 0.72}
          scale={7}
          blur={1.8}
          far={4}
          frames={1}
          resolution={isMobile ? 256 : 512}
          color="#000000"
        />

        {/* Smooth 360° Orbit Controls */}
        <CameraRig viewMode={viewMode} onFirstInteract={onFirstInteract} />
      </Canvas>
    </div>
  );
}
