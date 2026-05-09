import { Canvas, useFrame } from '@react-three/fiber'
import { Stars, OrbitControls, Line } from '@react-three/drei'
import { EffectComposer, Bloom } from '@react-three/postprocessing'
import * as THREE from 'three'
import { useRef, useMemo } from 'react'

const SEV_COLORS = {
  CRITICAL: '#ff0040',
  HIGH: '#ff6600',
  MEDIUM: '#ffaa00',
  LOW: '#00ff88',
  INFO: '#00aaff',
}

function hashStr(str) {
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h) ^ str.charCodeAt(i)
  return Math.abs(h)
}

function latLngToVec3(lat, lng, r) {
  const phi = (90 - lat) * (Math.PI / 180)
  const theta = (lng + 180) * (Math.PI / 180)
  return new THREE.Vector3(
    -(r * Math.sin(phi) * Math.cos(theta)),
    r * Math.cos(phi),
    r * Math.sin(phi) * Math.sin(theta)
  )
}

function incidentPosition(id, r = 2.55) {
  const h = hashStr(id)
  const lat = ((h % 160) - 80)
  const lng = (((h >> 8) % 360) - 180)
  return latLngToVec3(lat, lng, r)
}

// ----- Threat Node -----
function ThreatNode({ incident }) {
  const coreRef = useRef()
  const ringRef = useRef()
  const color = SEV_COLORS[incident.severity] || '#ffffff'
  const pos = useMemo(() => incidentPosition(incident.id), [incident.id])

  useFrame(({ clock }) => {
    const t = clock.elapsedTime
    if (coreRef.current) {
      const s = 1 + 0.5 * Math.sin(t * 4 + pos.x)
      coreRef.current.scale.setScalar(s)
    }
    if (ringRef.current) {
      ringRef.current.material.opacity = 0.2 + 0.3 * Math.abs(Math.sin(t * 2))
      ringRef.current.rotation.z += 0.03
    }
  })

  return (
    <group position={pos.toArray()}>
      <mesh ref={coreRef}>
        <sphereGeometry args={[0.05, 8, 8]} />
        <meshBasicMaterial color={color} />
      </mesh>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.08, 0.11, 16]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}

// ----- Connection Lines (critical only) -----
function CriticalLines({ incidents }) {
  return (
    <>
      {incidents
        .filter((i) => i.severity === 'CRITICAL')
        .map((i) => {
          const pos = incidentPosition(i.id)
          return (
            <Line
              key={i.id}
              points={[pos.toArray(), [0, 0, 0]]}
              color="#ff0040"
              transparent
              opacity={0.2}
              lineWidth={0.5}
            />
          )
        })}
    </>
  )
}

// ----- Scanning Ring -----
function ScanRing() {
  const ref = useRef()
  useFrame(({ clock }) => {
    ref.current.position.y = Math.sin(clock.elapsedTime * 0.4) * 2.5
    ref.current.material.opacity = 0.4 + 0.2 * Math.sin(clock.elapsedTime * 2)
  })
  return (
    <mesh ref={ref} rotation={[Math.PI / 2, 0, 0]}>
      <torusGeometry args={[2.52, 0.012, 8, 128]} />
      <meshBasicMaterial color="#00d4ff" transparent opacity={0.5} />
    </mesh>
  )
}

// ----- Data Particles -----
function DataParticles({ count = 250 }) {
  const ref = useRef()
  const positions = useMemo(() => {
    const arr = new Float32Array(count * 3)
    for (let i = 0; i < count; i++) {
      const r = 3 + Math.random() * 10
      const theta = Math.random() * Math.PI * 2
      const phi = Math.acos(2 * Math.random() - 1)
      arr[i * 3] = r * Math.sin(phi) * Math.cos(theta)
      arr[i * 3 + 1] = r * Math.sin(phi) * Math.sin(theta)
      arr[i * 3 + 2] = r * Math.cos(phi)
    }
    return arr
  }, [count])

  useFrame(({ clock }) => {
    if (ref.current) ref.current.rotation.y = clock.elapsedTime * 0.015
  })

  return (
    <points ref={ref}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" count={count} array={positions} itemSize={3} />
      </bufferGeometry>
      <pointsMaterial size={0.025} color="#00aaff" transparent opacity={0.35} sizeAttenuation />
    </points>
  )
}

// ----- Orbital Rings -----
function OrbitalRings() {
  const r1 = useRef()
  const r2 = useRef()
  const r3 = useRef()
  useFrame((_, d) => {
    r1.current.rotation.z += d * 0.08
    r2.current.rotation.x += d * 0.05
    r3.current.rotation.y += d * 0.03
  })
  return (
    <>
      <mesh ref={r1} rotation={[0.4, 0, 0.2]}>
        <torusGeometry args={[3.6, 0.008, 4, 128]} />
        <meshBasicMaterial color="#003366" transparent opacity={0.5} />
      </mesh>
      <mesh ref={r2} rotation={[Math.PI / 3, 0.3, 0]}>
        <torusGeometry args={[4.3, 0.006, 4, 128]} />
        <meshBasicMaterial color="#004488" transparent opacity={0.4} />
      </mesh>
      <mesh ref={r3} rotation={[0, 0, Math.PI / 5]}>
        <torusGeometry args={[5.1, 0.005, 4, 128]} />
        <meshBasicMaterial color="#002244" transparent opacity={0.3} />
      </mesh>
    </>
  )
}

// ----- Cyber Globe -----
function CyberGlobe({ incidents = [] }) {
  const globeRef = useRef()
  const atmRef = useRef()

  useFrame((_, d) => {
    globeRef.current.rotation.y += d * 0.04
    atmRef.current.rotation.y -= d * 0.02
  })

  return (
    <group>
      <group ref={globeRef}>
        {/* Outer wireframe */}
        <mesh>
          <sphereGeometry args={[2.5, 40, 40]} />
          <meshBasicMaterial color="#00ccff" wireframe transparent opacity={0.07} />
        </mesh>
        {/* Dense inner wireframe */}
        <mesh>
          <sphereGeometry args={[2.48, 20, 20]} />
          <meshBasicMaterial color="#0044ff" wireframe transparent opacity={0.04} />
        </mesh>
        {/* Solid core */}
        <mesh>
          <sphereGeometry args={[2.44, 32, 32]} />
          <meshStandardMaterial
            color="#000d1a"
            emissive="#001833"
            emissiveIntensity={0.6}
            metalness={0.9}
            roughness={0.1}
          />
        </mesh>
        {/* Threat nodes */}
        {incidents.map((inc) => (
          <ThreatNode key={inc.id} incident={inc} />
        ))}
        {/* Critical lines */}
        <CriticalLines incidents={incidents} />
      </group>

      {/* Atmosphere */}
      <mesh ref={atmRef}>
        <sphereGeometry args={[2.65, 32, 32]} />
        <meshBasicMaterial color="#0055ff" transparent opacity={0.025} side={THREE.BackSide} />
      </mesh>

      <ScanRing />
    </group>
  )
}

// ----- Grid Floor -----
function GridFloor() {
  return (
    <gridHelper args={[50, 50, '#001a33', '#001a33']} position={[0, -3.8, 0]} />
  )
}

// ----- Hex Grid Overlay (decorative) -----
function HexRing() {
  const ref = useRef()
  useFrame((_, d) => { ref.current.rotation.y += d * 0.01 })
  return (
    <mesh ref={ref} position={[0, 0, 0]}>
      <torusGeometry args={[6, 0.003, 6, 6]} />
      <meshBasicMaterial color="#003355" transparent opacity={0.3} />
    </mesh>
  )
}

// ----- Main Export -----
export default function Scene3D({ incidents = [] }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 0 }}>
      <Canvas
        camera={{ position: [0, 1.5, 7.5], fov: 55 }}
        gl={{ antialias: true, alpha: false }}
        style={{ background: 'linear-gradient(to bottom, #000814 0%, #000d1f 100%)' }}
      >
        <ambientLight intensity={0.15} />
        <pointLight position={[5, 8, 5]} intensity={1.2} color="#00aaff" />
        <pointLight position={[-8, -5, -8]} intensity={0.6} color="#0033ff" />
        <pointLight position={[0, 0, 0]} intensity={0.3} color="#003366" />

        <Stars radius={120} depth={60} count={6000} factor={3} saturation={0.3} fade speed={0.5} />

        <CyberGlobe incidents={incidents} />
        <GridFloor />
        <OrbitalRings />
        <DataParticles count={300} />
        <HexRing />

        <EffectComposer>
          <Bloom luminanceThreshold={0.15} luminanceSmoothing={0.85} intensity={0.9} mipmapBlur />
        </EffectComposer>

        <OrbitControls
          enableZoom={false}
          enablePan={false}
          autoRotate
          autoRotateSpeed={0.25}
          minPolarAngle={Math.PI / 3.5}
          maxPolarAngle={Math.PI / 1.8}
          dampingFactor={0.05}
          enableDamping
        />
      </Canvas>
    </div>
  )
}
