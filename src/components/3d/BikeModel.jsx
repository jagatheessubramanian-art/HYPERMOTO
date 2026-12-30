import React, { useRef, useMemo, useEffect, Suspense, Component } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html, Line, useGLTF } from '@react-three/drei';
import * as THREE from 'three';

// TODO: Place your motorcycle GLB file in /public/models/ and update this filename if needed
const MOTORCYCLE_GLB_PATH = '/models/motorcycle.glb';

// Custom GLSL Fresnel + Scanline Hologram Shader
function createHologramMaterial(colorHex = '#38bdf8') {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uColor: { value: new THREE.Color(colorHex) },
      uCoreColor: { value: new THREE.Color('#d8fbff') }
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        vViewDir = normalize(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform vec3 uCoreColor;
      varying vec3 vNormalWorld;
      varying vec3 vViewDir;
      varying vec3 vWorldPos;

      void main() {
        float ndv = abs(dot(normalize(vNormalWorld), normalize(vViewDir)));
        float fresnel = pow(1.0 - clamp(ndv, 0.0, 1.0), 2.2);

        // Fine moving scanlines
        float scanline = 0.85 + 0.15 * sin(vWorldPos.y * 55.0 - uTime * 3.5);
        float sweep = smoothstep(0.92, 1.0, sin(vWorldPos.y * 2.2 - uTime * 1.4));

        // Base translucent body + bright icy rim glow
        vec3 col = mix(uColor * 0.65, uCoreColor, fresnel * 0.9 + sweep * 0.25);
        col *= scanline;

        float alpha = clamp(0.14 + fresnel * 0.82 + sweep * 0.12, 0.0, 0.95);
        gl_FragColor = vec4(col, alpha);
      }
    `,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.FrontSide
  });
}

class ModelErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }
  static getDerivedStateFromError() {
    return { hasError: true };
  }
  componentDidCatch(err) {
    console.warn('GLB model failed to load, falling back to procedural bike:', err?.message || err);
  }
  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function GLTFBikeModel({
  primaryColor = '#ff2d55',
  materialProps = {},
  holoColor = '#38bdf8',
  xrayMode = false,
  rpm,
  isRevving
}) {
  const { scene } = useGLTF(MOTORCYCLE_GLB_PATH);
  const groupRef = useRef();

  const holoMaterial = useMemo(() => createHologramMaterial(holoColor), []);
  const solidMaterial = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(primaryColor),
        roughness: materialProps.roughness ?? 0.22,
        metalness: materialProps.metalness ?? 0.78,
        clearcoat: materialProps.clearcoat ?? 1.0,
        clearcoatRoughness: materialProps.clearcoatRoughness ?? 0.08,
        envMapIntensity: 1.55
      }),
    []
  );

  useEffect(() => {
    holoMaterial.uniforms.uColor.value.set(holoColor);
  }, [holoColor, holoMaterial]);

  useEffect(() => {
    solidMaterial.color.set(primaryColor);
    solidMaterial.roughness = materialProps.roughness ?? 0.22;
    solidMaterial.metalness = materialProps.metalness ?? 0.78;
    solidMaterial.clearcoat = materialProps.clearcoat ?? 1.0;
    solidMaterial.clearcoatRoughness = materialProps.clearcoatRoughness ?? 0.08;
    solidMaterial.needsUpdate = true;
  }, [primaryColor, materialProps, solidMaterial]);

  useEffect(() => {
    return () => {
      holoMaterial.dispose();
      solidMaterial.dispose();
    };
  }, [holoMaterial, solidMaterial]);

  const clonedScene = useMemo(() => {
    const clone = scene.clone(true);

    // Ensure geometry has normals for solid paint lighting & Fresnel hologram shading
    clone.traverse((child) => {
      if (!child.isMesh || !child.geometry) return;
      if (!child.geometry.attributes?.normal) {
        child.geometry.computeVertexNormals();
      }
      child.castShadow = false;
      child.receiveShadow = false;
    });

    const box = new THREE.Box3().setFromObject(clone);
    const size = new THREE.Vector3();
    box.getSize(size);

    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetScale = 4.25 / maxDim;
    clone.scale.setScalar(targetScale);

    // Center X/Z and rest cleanly on the pedestal (slightly lifted in X-ray hologram mode)
    clone.updateMatrixWorld(true);
    const scaledBox = new THREE.Box3().setFromObject(clone);
    const scaledCenter = new THREE.Vector3();
    scaledBox.getCenter(scaledCenter);
    clone.position.x -= scaledCenter.x;
    clone.position.z -= scaledCenter.z;
    clone.position.y -= scaledBox.min.y - 0.28;

    return clone;
  }, [scene]);

  useEffect(() => {
    clonedScene.traverse((child) => {
      if (!child.isMesh) return;
      child.material = xrayMode ? holoMaterial : solidMaterial;
      child.castShadow = false;
      child.receiveShadow = false;
    });
  }, [clonedScene, xrayMode, holoMaterial, solidMaterial]);

  useFrame((state) => {
    if (!groupRef.current) return;
    if (!xrayMode && !isRevving) {
      if (Math.abs(groupRef.current.position.y) > 0.001) {
        groupRef.current.position.y *= 0.85;
      } else {
        groupRef.current.position.y = 0;
      }
      return;
    }
    const t = state.clock.getElapsedTime();
    if (xrayMode) {
      holoMaterial.uniforms.uTime.value = t;
    }
    const targetHover = xrayMode ? 0.38 + Math.sin(t * 1.4) * 0.045 : 0;
    const vibe = isRevving ? Math.sin(t * 50) * (rpm / 14000) * 0.012 : 0;
    groupRef.current.position.y += (targetHover - groupRef.current.position.y) * 0.12 + vibe;
  });

  return (
    <group ref={groupRef}>
      <primitive object={clonedScene} />
    </group>
  );
}

export function BikeModel({
  primaryColor = '#ff2d55',
  holoColor = '#38bdf8',
  finish = 'gloss',
  wheelFinish = 'anodized-gold',
  exhaustStyle = 'titanium',
  carbonPkg = false,
  xrayMode = false,
  rpm = 1000,
  isRevving = false,
  activeHotspot = null,
  showHotspots = true,
  onSelectHotspot = () => {}
}) {
  const bikeGroup = useRef();
  const frontWheelRef = useRef();
  const rearWheelRef = useRef();
  const [expandedHotspot, setExpandedHotspot] = React.useState(null);

  // Material roughness & metalness based on finish selection
  const materialProps = {
    gloss: { roughness: 0.15, metalness: 0.85, clearcoat: 1.0, clearcoatRoughness: 0.1 },
    matte: { roughness: 0.8, metalness: 0.2, clearcoat: 0.0, clearcoatRoughness: 0.9 },
    satin: { roughness: 0.35, metalness: 0.6, clearcoat: 0.3, clearcoatRoughness: 0.4 },
    carbon: { roughness: 0.4, metalness: 0.5, clearcoat: 0.8, clearcoatRoughness: 0.2 }
  }[finish] || { roughness: 0.2, metalness: 0.8, clearcoat: 0.8 };

  // Wheel material colors
  const wheelColorMap = {
    'anodized-gold': '#d4af37',
    'carbon-black': '#111625',
    'machined-silver': '#cbd5e1'
  };
  const wheelRimColor = wheelColorMap[wheelFinish] || '#d4af37';

  // Exhaust material colors
  const exhaustColorMap = {
    stock: '#94a3b8',
    race: '#334155',
    titanium: '#38bdf8'
  };
  const exhaustColor = exhaustColorMap[exhaustStyle] || '#38bdf8';

  // Animate wheel rotation & engine vibration based on RPM
  useFrame((state, delta) => {
    const rotSpeed = isRevving ? (rpm / 800) * delta * 10 : 0.5 * delta;
    if (frontWheelRef.current) frontWheelRef.current.rotation.x += rotSpeed;
    if (rearWheelRef.current) rearWheelRef.current.rotation.x += rotSpeed;

    if (bikeGroup.current && isRevving) {
      const vibe = Math.sin(state.clock.getElapsedTime() * 50) * (rpm / 14000) * 0.015;
      bikeGroup.current.position.y = vibe;
    } else if (bikeGroup.current) {
      bikeGroup.current.position.y = 0;
    }
  });

  return (
    <group position={[0, 0, 0]} dispose={null}>
      <ModelErrorBoundary
        fallback={
          <group ref={bikeGroup}>
            {/* --- MAIN CHASSIS / TRELLIS FRAME --- */}
      <mesh position={[0, 1.1, 0]} rotation={[0, 0, 0.2]}>
        <cylinderGeometry args={[0.06, 0.06, 2.2, 16]} />
        <meshStandardMaterial color={carbonPkg ? "#1e293b" : "#334155"} metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0.2, 1.25, 0.3]} rotation={[0, 0, -0.4]}>
        <cylinderGeometry args={[0.04, 0.04, 1.6, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>
      <mesh position={[0.2, 1.25, -0.3]} rotation={[0, 0, -0.4]}>
        <cylinderGeometry args={[0.04, 0.04, 1.6, 16]} />
        <meshStandardMaterial color="#475569" metalness={0.8} roughness={0.3} />
      </mesh>

      {/* --- FUEL TANK --- */}
      <mesh position={[0.2, 1.45, 0]} rotation={[0, 0, -0.1]}>
        <sphereGeometry args={[0.55, 32, 16]} />
        <meshPhysicalMaterial color={primaryColor} {...materialProps} />
      </mesh>
      {/* Tank Top Cover */}
      <mesh position={[0.25, 1.75, 0]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.6, 0.12, 0.45]} />
        <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.1} />
      </mesh>
      {/* Fuel Cap */}
      <mesh position={[0.3, 1.82, 0]}>
        <cylinderGeometry args={[0.1, 0.1, 0.04, 24]} />
        <meshStandardMaterial color="#64748b" metalness={0.95} roughness={0.1} />
      </mesh>

      {/* --- FAIRINGS & BODYWORK --- */}
      {/* Front Nose Fairing */}
      <mesh position={[1.1, 1.45, 0]} rotation={[0, 0, -0.35]}>
        <coneGeometry args={[0.38, 0.9, 32]} />
        <meshPhysicalMaterial color={primaryColor} {...materialProps} />
      </mesh>
      {/* Side Fairing Left */}
      <mesh position={[0.5, 1.1, 0.35]} rotation={[0.2, 0.3, -0.2]}>
        <boxGeometry args={[0.9, 0.7, 0.08]} />
        <meshPhysicalMaterial color={primaryColor} {...materialProps} />
      </mesh>
      {/* Side Fairing Right */}
      <mesh position={[0.5, 1.1, -0.35]} rotation={[-0.2, -0.3, -0.2]}>
        <boxGeometry args={[0.9, 0.7, 0.08]} />
        <meshPhysicalMaterial color={primaryColor} {...materialProps} />
      </mesh>

      {/* Aero Winglets (Carbon Pkg Option) */}
      {carbonPkg && (
        <group position={[1.0, 1.25, 0]}>
          <mesh position={[0, 0, 0.45]} rotation={[0.2, 0.5, 0]}>
            <boxGeometry args={[0.35, 0.04, 0.3]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
          </mesh>
          <mesh position={[0, 0, -0.45]} rotation={[-0.2, -0.5, 0]}>
            <boxGeometry args={[0.35, 0.04, 0.3]} />
            <meshStandardMaterial color="#0f172a" roughness={0.4} metalness={0.6} />
          </mesh>
        </group>
      )}

      {/* Twin LED Headlights */}
      <mesh position={[1.45, 1.35, 0.15]} rotation={[0, 1.57, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#00f3ff" emissiveIntensity={3.5} />
      </mesh>
      <mesh position={[1.45, 1.35, -0.15]} rotation={[0, 1.57, 0]}>
        <cylinderGeometry args={[0.07, 0.07, 0.05, 16]} />
        <meshStandardMaterial color="#ffffff" emissive="#00f3ff" emissiveIntensity={3.5} />
      </mesh>

      {/* Windshield */}
      <mesh position={[1.0, 1.72, 0]} rotation={[0, 0, -0.6]}>
        <boxGeometry args={[0.45, 0.02, 0.38]} />
        <meshPhysicalMaterial color="#38bdf8" transmission={0.85} opacity={0.6} transparent roughness={0.1} ior={1.5} />
      </mesh>

      {/* RIDER SEAT & TAIL SECTION */}
      <mesh position={[-0.25, 1.28, 0]} rotation={[0, 0, 0.1]}>
        <boxGeometry args={[0.55, 0.12, 0.42]} />
        <meshStandardMaterial color="#1e293b" roughness={0.9} metalness={0.1} />
      </mesh>
      <mesh position={[-0.7, 1.4, 0]} rotation={[0, 0, 0.2]}>
        <boxGeometry args={[0.5, 0.2, 0.32]} />
        <meshPhysicalMaterial color={primaryColor} {...materialProps} />
      </mesh>
      {/* OLED Taillight Strip */}
      <mesh position={[-0.96, 1.45, 0]}>
        <boxGeometry args={[0.05, 0.08, 0.25]} />
        <meshStandardMaterial color="#ff0044" emissive="#ff0044" emissiveIntensity={4} />
      </mesh>

      {/* --- ENGINE BLOCK & TRANSMISSION --- */}
      <group position={[0.1, 0.75, 0]}>
        <mesh position={[0, 0, 0]}>
          <boxGeometry args={[0.65, 0.55, 0.5]} />
          <meshStandardMaterial color="#1e293b" metalness={0.9} roughness={0.2} />
        </mesh>
        {[0.1, 0.0, -0.1].map((y, i) => (
          <mesh key={i} position={[0.05, y, 0]}>
            <boxGeometry args={[0.7, 0.03, 0.54]} />
            <meshStandardMaterial color="#475569" metalness={0.95} roughness={0.1} />
          </mesh>
        ))}
        {/* Clutch Cover */}
        <mesh position={[-0.1, 0, 0.28]} rotation={[1.57, 0, 0]}>
          <cylinderGeometry args={[0.18, 0.18, 0.06, 24]} />
          <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
        </mesh>
      </group>

      {/* --- HIGH-DETAIL BRAKE LINES & HYDRAULIC HOSES --- */}
      {/* Left Caliper to Handlebar Hydraulic Line */}
      <mesh position={[1.35, 1.05, 0.2]} rotation={[0, 0, -0.6]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.3} />
      </mesh>
      {/* Right Caliper to Handlebar Hydraulic Line */}
      <mesh position={[1.35, 1.05, -0.2]} rotation={[0, 0, -0.6]}>
        <cylinderGeometry args={[0.012, 0.012, 1.1, 12]} />
        <meshStandardMaterial color="#0f172a" roughness={0.5} metalness={0.3} />
      </mesh>

      {/* --- FRONT SUSPENSION & HANDLEBARS --- */}
      <group position={[1.25, 0.8, 0]} rotation={[0, 0, -0.38]}>
        <mesh position={[0, 0.4, 0.22]}>
          <cylinderGeometry args={[0.045, 0.045, 1.3, 16]} />
          <meshStandardMaterial color="#d4af37" metalness={0.95} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.4, -0.22]}>
          <cylinderGeometry args={[0.045, 0.045, 1.3, 16]} />
          <meshStandardMaterial color="#d4af37" metalness={0.95} roughness={0.1} />
        </mesh>
        <mesh position={[0, 0.95, 0]}>
          <boxGeometry args={[0.15, 0.08, 0.6]} />
          <meshStandardMaterial color="#0f172a" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.05, 1.08, 0]} rotation={[-0.5, 0, 0]}>
          <boxGeometry args={[0.04, 0.18, 0.28]} />
          <meshStandardMaterial color="#090d16" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[-0.07, 1.08, 0]} rotation={[-0.5, 0, 0]}>
          <planeGeometry args={[0.16, 0.25]} />
          <meshStandardMaterial color="#00f3ff" emissive="#00f3ff" emissiveIntensity={1.2} />
        </mesh>
      </group>

      {/* --- REAR SWINGARM & MONOSHOCK --- */}
      <group position={[-0.45, 0.6, 0]}>
        <mesh position={[0, 0, 0.2]} rotation={[0, 0, 0.15]}>
          <boxGeometry args={[0.85, 0.1, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0, -0.2]} rotation={[0, 0, 0.15]}>
          <boxGeometry args={[0.85, 0.1, 0.08]} />
          <meshStandardMaterial color="#334155" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[0.2, 0.2, 0]} rotation={[0, 0, 0.8]}>
          <cylinderGeometry args={[0.07, 0.07, 0.45, 16]} />
          <meshStandardMaterial color="#eab308" metalness={0.8} roughness={0.3} />
        </mesh>
      </group>

      {/* --- EXHAUST SYSTEM WITH HEAT GRADIENT --- */}
      <group position={[-0.1, 0.45, 0.28]} rotation={[0, 0.2, 0.25]}>
        <mesh position={[0.4, 0.1, -0.1]}>
          <cylinderGeometry args={[0.04, 0.04, 0.7, 16]} />
          <meshStandardMaterial color="#64748b" metalness={0.9} roughness={0.2} />
        </mesh>
        <mesh position={[-0.3, 0.2, 0]}>
          <cylinderGeometry args={[0.09, 0.12, 0.85, 24]} />
          <meshStandardMaterial color={exhaustColor} metalness={0.9} roughness={0.1} />
        </mesh>
        <mesh position={[-0.75, 0.2, 0]} rotation={[0, 0, 1.57]}>
          <cylinderGeometry args={[0.08, 0.08, 0.08, 24]} />
          <meshStandardMaterial color="#0f172a" metalness={0.95} roughness={0.1} />
        </mesh>
      </group>

      {/* --- FRONT WHEEL ASSEMBLY --- */}
      <group position={[1.45, 0.45, 0]}>
        <group ref={frontWheelRef}>
          <mesh rotation={[1.57, 0, 0]}>
            <torusGeometry args={[0.45, 0.13, 24, 48]} />
            <meshStandardMaterial color="#111827" roughness={0.9} metalness={0.1} />
          </mesh>
          <mesh rotation={[1.57, 0, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 0.18, 24]} />
            <meshStandardMaterial color={wheelRimColor} metalness={0.95} roughness={0.15} />
          </mesh>
          {[0, 0.78, 1.57, 2.35].map((angle, i) => (
            <mesh key={i} rotation={[0, 0, angle]}>
              <boxGeometry args={[0.65, 0.04, 0.12]} />
              <meshStandardMaterial color={wheelRimColor} metalness={0.95} roughness={0.15} />
            </mesh>
          ))}
          <mesh position={[0, 0, 0.11]} rotation={[1.57, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.02, 32]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh position={[0, 0, -0.11]} rotation={[1.57, 0, 0]}>
            <cylinderGeometry args={[0.3, 0.3, 0.02, 32]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.9} roughness={0.2} />
          </mesh>
        </group>
        <mesh position={[0.2, 0.15, 0.12]}>
          <boxGeometry args={[0.16, 0.12, 0.08]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
        <mesh position={[0.2, 0.15, -0.12]}>
          <boxGeometry args={[0.16, 0.12, 0.08]} />
          <meshStandardMaterial color="#dc2626" metalness={0.8} roughness={0.2} />
        </mesh>
      </group>

      {/* --- REAR WHEEL ASSEMBLY & GOLD CHAIN --- */}
      <group position={[-0.95, 0.45, 0]}>
        <group ref={rearWheelRef}>
          <mesh rotation={[1.57, 0, 0]}>
            <torusGeometry args={[0.45, 0.17, 24, 48]} />
            <meshStandardMaterial color="#111827" roughness={0.9} metalness={0.1} />
          </mesh>
          <mesh rotation={[1.57, 0, 0]}>
            <cylinderGeometry args={[0.35, 0.35, 0.24, 24]} />
            <meshStandardMaterial color={wheelRimColor} metalness={0.95} roughness={0.15} />
          </mesh>
          {[0, 0.78, 1.57, 2.35].map((angle, i) => (
            <mesh key={i} rotation={[0, 0, angle]}>
              <boxGeometry args={[0.65, 0.04, 0.16]} />
              <meshStandardMaterial color={wheelRimColor} metalness={0.95} roughness={0.15} />
            </mesh>
          ))}
          {/* Gold Chain Drive Segment */}
          <mesh position={[0, 0, -0.15]} rotation={[1.57, 0, 0]}>
            <cylinderGeometry args={[0.25, 0.25, 0.03, 32]} />
            <meshStandardMaterial color="#eab308" metalness={0.9} roughness={0.1} />
          </mesh>
        </group>
      </group>
          </group>
        }
      >
        <Suspense fallback={null}>
          <GLTFBikeModel
            primaryColor={primaryColor}
            materialProps={materialProps}
            holoColor={holoColor}
            xrayMode={xrayMode}
            rpm={rpm}
            isRevving={isRevving}
          />
        </Suspense>
      </ModelErrorBoundary>

      {/* --- INTERACTIVE 3D HOTSPOTS (DOTS ONLY, LABEL APPEARS ON TAP) --- */}
      {showHotspots && (
        <>
          {[
            { id: 'engine', pos: [0.0, xrayMode ? 1.5 : 1.08, 0.06], color: '#22d3ee', full: 'Engine & Power' },
            { id: 'brakes', pos: [0.18, xrayMode ? 1.25 : 0.82, 1.45], color: '#f43f5e', full: 'Brembo Brakes' },
            { id: 'exhaust', pos: [-0.3, xrayMode ? 1.32 : 0.9, -1.28], color: '#f59e0b', full: 'Exhaust System' },
            { id: 'cockpit', pos: [0.0, xrayMode ? 2.3 : 1.9, 0.86], color: '#a855f7', full: 'Cockpit & TFT' }
          ].map((h) => {
            const isExpanded = expandedHotspot === h.id;
            return (
              <group key={h.id} position={h.pos}>
                <Html center zIndexRange={[10, 0]}>
                  <div className="hotspot-dot-wrapper">
                    <button
                      type="button"
                      className={`hotspot-dot ${isExpanded || activeHotspot === h.id ? 'active' : ''}`}
                      style={{
                        '--dot-color': h.color
                      }}
                      aria-label={h.full}
                      title={h.full}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isExpanded) {
                          setExpandedHotspot(null);
                        } else {
                          setExpandedHotspot(h.id);
                          onSelectHotspot(h.id);
                        }
                      }}
                    >
                      <span className="hotspot-dot-ring" />
                      <span className="hotspot-dot-core" />
                    </button>
                    {isExpanded && (
                      <button
                        type="button"
                        className="hotspot-popover-label"
                        style={{ borderColor: h.color }}
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelectHotspot(h.id);
                        }}
                      >
                        {h.full}
                      </button>
                    )}
                  </div>
                </Html>
              </group>
            );
          })}
        </>
      )}
    </group>
  );
}
