import { Suspense, useEffect, useMemo } from "react";
import { Canvas } from "@react-three/fiber";
import { Bounds, Center, Grid, OrbitControls } from "@react-three/drei";
import type { BufferGeometry, Object3D } from "three";
import type { LoadedModel } from "@/features/model-drop";

export interface ModelViewerProps {
  model: LoadedModel | null;
  className?: string;
  /** WebGL canvas после создания — для thumbnail (нужен preserveDrawingBuffer). */
  onCanvasReady?: (canvas: HTMLCanvasElement | null) => void;
}

function GeometryMesh({ geometry }: { geometry: BufferGeometry }) {
  const prepared = useMemo(() => {
    const clone = geometry.clone();
    clone.computeVertexNormals();
    return clone;
  }, [geometry]);

  useEffect(() => {
    return () => {
      prepared.dispose();
    };
  }, [prepared]);

  return (
    <mesh geometry={prepared} castShadow receiveShadow>
      <meshStandardMaterial color="#64748b" metalness={0.15} roughness={0.55} />
    </mesh>
  );
}

function ObjectScene({ object }: { object: Object3D }) {
  const scene = useMemo(() => object.clone(true), [object]);
  return <primitive object={scene} />;
}

function ModelContent({ model }: { model: LoadedModel }) {
  return (
    <Bounds fit clip observe margin={1.35}>
      <Center>
        {model.format === "stl" ? (
          <GeometryMesh geometry={model.geometry} />
        ) : (
          <ObjectScene object={model.object} />
        )}
      </Center>
    </Bounds>
  );
}

function EmptyHint() {
  return (
    <mesh position={[0, 0.4, 0]}>
      <boxGeometry args={[1.2, 0.8, 0.8]} />
      <meshStandardMaterial color="#cbd5e1" wireframe />
    </mesh>
  );
}

export function ModelViewer({ model, className = "", onCanvasReady }: ModelViewerProps) {
  useEffect(() => {
    return () => {
      onCanvasReady?.(null);
    };
  }, [onCanvasReady]);

  return (
    <div className={`h-full min-h-[320px] w-full overflow-hidden bg-slate-100 ${className}`}>
      <Canvas
        camera={{ position: [2.5, 2, 3.5], fov: 42, near: 0.1, far: 200 }}
        dpr={[1, 1.75]}
        gl={{ antialias: true, preserveDrawingBuffer: true }}
        onCreated={({ gl }) => {
          onCanvasReady?.(gl.domElement);
        }}
      >
        <color attach="background" args={["#f1f5f9"]} />
        <ambientLight intensity={0.55} />
        <directionalLight position={[6, 10, 4]} intensity={1.1} castShadow />
        <directionalLight position={[-4, 3, -2]} intensity={0.35} />
        <Grid
          infiniteGrid
          fadeDistance={28}
          fadeStrength={4}
          sectionSize={1}
          cellSize={0.25}
          sectionColor="#94a3b8"
          cellColor="#cbd5e1"
        />
        <Suspense fallback={null}>
          {model ? (
            <ModelContent
              key={`${model.format}-${model.format === "stl" ? model.geometry.uuid : model.object.uuid}`}
              model={model}
            />
          ) : (
            <EmptyHint />
          )}
        </Suspense>
        <OrbitControls makeDefault enableDamping dampingFactor={0.08} />
      </Canvas>
    </div>
  );
}
