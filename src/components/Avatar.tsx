import { useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { Sphere, MeshDistortMaterial } from '@react-three/drei';
import type { Mesh } from 'three';

type AvatarProps = {
  state: 'idle' | 'thinking' | 'speaking' | 'listening';
  size?: number;
};

function Orb({ state }: { state: AvatarProps['state'] }) {
  const mesh = useRef<Mesh>(null);

  useFrame((_, delta) => {
    if (mesh.current) {
      mesh.current.rotation.x += delta * 0.2;
      mesh.current.rotation.y += delta * 0.3;
    }
  });

  // Colors based on state
  const colors = {
    idle: '#4f6ef7',
    thinking: '#9d4ff7',
    speaking: '#00ff88',
    listening: '#ff4f4f',
  };

  const distort = state === 'speaking' ? 0.6 : state === 'thinking' ? 0.45 : 0.3;
  const speed = state === 'speaking' ? 3 : state === 'thinking' ? 2 : 1.5;

  return (
    <Sphere ref={mesh} visible args={[1, 100, 200]} scale={1.8}>
      <MeshDistortMaterial
        color={colors[state]}
        attach="material"
        distort={distort}
        speed={speed}
        roughness={0.2}
      />
    </Sphere>
  );
}

export default function Avatar({ state, size = 48 }: AvatarProps) {
  return (
    <div style={{ width: size, height: size }}>
      <Canvas camera={{ position: [0, 0, 4] }}>
        <ambientLight intensity={0.5} />
        <directionalLight position={[10, 10, 5]} intensity={1} />
        <Orb state={state} />
      </Canvas>
    </div>
  );
}
