import React, { useState, useEffect, useRef, Suspense } from 'react';
import { motion, useMotionValue, useTransform, useVelocity, animate } from 'framer-motion';
import { Canvas, useFrame } from '@react-three/fiber';
import { useGLTF, Center } from '@react-three/drei';
import * as THREE from 'three';
import AudioController from './AudioController';
import carbonTexture from '../assets/carbon_fiber_texture.png';

// ═══════════════════════════════════════════════════════════════════════
// 3D CAR MODEL SUB-COMPONENT (Strict Center Hover Bounding Box)
// ═══════════════════════════════════════════════════════════════════════
function CarModel({ revealProgress, isRevealed }) {
  const { scene } = useGLTF('/lamborghini_essenza_scv12.glb');
  const groupRef = useRef();

  const pointerRotationY = useRef(0);
  const pointerRotationX = useRef(0);

  useEffect(() => {
    if (scene) {
      scene.traverse((child) => {
        if (child.isMesh) {
          child.castShadow = true;
          child.receiveShadow = true;
          if (child.material) {
            child.material.envMapIntensity = 3.0;
            child.material.needsUpdate = true;
          }
        }
      });
    }

    const handleMouseMove = (e) => {
      if (!isRevealed) return;

      // Calculate absolute screen percentage coordinates
      const pctX = e.clientX / window.innerWidth;
      const pctY = e.clientY / window.innerHeight;

      // STRICT ZONE: Trigger rotation ONLY when cursor is inside the center 35% of the viewport width/height
      if (pctX >= 0.325 && pctX <= 0.675 && pctY >= 0.325 && pctY <= 0.675) {
        // Normalize screen coordinates inside the inner center bounds (-1 to 1)
        const x = ((pctX - 0.325) / 0.35) * 2 - 1;
        const y = -(((pctY - 0.325) / 0.35) * 2 - 1);

        pointerRotationY.current = x * (Math.PI / 5);  // Smooth responsive sweep angle
        pointerRotationX.current = y * (Math.PI / 18); // Elegant dynamic vertical tilt
      } else {
        // Smoothly ease back to default display stance when cursor leaves the car mesh area
        pointerRotationY.current = 0;
        pointerRotationX.current = 0;
      }
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [scene, isRevealed]);

  useFrame((state) => {
    if (!groupRef.current) return;

    if (isRevealed) {
      // Flawless cursor hover tracking with ultra-smooth dampening interpolation
      groupRef.current.rotation.y += (pointerRotationY.current - groupRef.current.rotation.y) * 0.05;
      groupRef.current.rotation.x += (pointerRotationX.current - groupRef.current.rotation.x) * 0.05;

      // Fine-tuned hovering micro-suspension floating float
      groupRef.current.position.y = -0.4 + Math.sin(state.clock.elapsedTime * 0.6) * 0.02;
    } else {
      const targetRotation = (revealProgress - 0.5) * (Math.PI / 6);
      groupRef.current.rotation.y += (targetRotation - groupRef.current.rotation.y) * 0.1;
      groupRef.current.rotation.x += (0 - groupRef.current.rotation.x) * 0.1;
      groupRef.current.position.y = -0.4;
    }
  });

  return (
    <group ref={groupRef} dispose={null}>
      <primitive object={scene} scale={0.35} position={[0, -0.4, -0.8]} rotation={[0, -Math.PI / 3.5, 0]} />
    </group>
  );
}

useGLTF.preload('/lamborghini_essenza_scv12.glb');

// ═══════════════════════════════════════════════════════════════════════
// INDUSTRIAL RACING TECH STUDIO STAGE GRID
// ═══════════════════════════════════════════════════════════════════════
function GroundPlane() {
  return (
    <group position={[0, -1.2, 0]}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[120, 120]} />
        <meshStandardMaterial
          color="#030503"
          roughness={0.2}
          metalness={0.9}
          transparent
          opacity={0.9}
        />
      </mesh>
      <gridHelper args={[80, 40, '#10b981', '#1f2937']} position={[0, 0.01, 0]} opacity={0.35} transparent />
    </group>
  );
}

function SuspenseMatrix() {
  return (
    <div
      className="absolute inset-0 flex flex-col items-center justify-center z-40"
      style={{ background: 'radial-gradient(ellipse at center, #0a0f0a 0%, #000000 70%)' }}
    >
      <div className="w-12 h-12 border border-emerald-500/10 rounded-full animate-pulse" />
      <div className="text-emerald-500 font-mono text-xs tracking-[0.3em] uppercase mt-4">
        CALIBRATING RESPONSE HUD DIRECTIVES...
      </div>
    </div>
  );
}

export default function RevealGate() {
  const containerRef = useRef(null);
  const [dimensions, setDimensions] = useState({ width: window.innerWidth || 1200, height: window.innerHeight || 800 });
  const [isRevealed, setIsRevealed] = useState(false);
  const [revealProgress, setRevealProgress] = useState(0);
  const [rpm, setRpm] = useState(1000);
  const [audioActive, setAudioActive] = useState(false);

  const dragX = useMotionValue(0);
  const dragVelocity = useVelocity(dragX);
  const revealProgressMV = useTransform(dragX, [0, dimensions.width], [0, 1]);
  const swipeIndicatorOpacity = useTransform(revealProgressMV, [0, 0.4], [1, 0]);

  useEffect(() => {
    const updateDimensions = () => {
      if (containerRef.current) {
        setDimensions({
          width: containerRef.current.offsetWidth,
          height: containerRef.current.offsetHeight,
        });
      }
    };
    window.addEventListener('resize', updateDimensions);
    return () => window.removeEventListener('resize', updateDimensions);
  }, []);

  useEffect(() => {
    const unsubscribeX = dragX.on('change', (value) => {
      const progress = Math.min(Math.max(value / dimensions.width, 0), 1);
      setRevealProgress(progress);
      if (progress > 0.05 && !audioActive) setAudioActive(true);
    });

    const unsubscribeVelocity = dragVelocity.on('change', (vel) => {
      const speed = Math.abs(vel);
      const targetRpm = Math.min(1000 + speed * 2.2, 8500);
      setRpm((prev) => prev + (targetRpm - prev) * 0.15);
    });

    return () => {
      unsubscribeX();
      unsubscribeVelocity();
    };
  }, [dimensions.width, audioActive, dragX, dragVelocity]);

  const handleDragEnd = () => {
    const currentX = dragX.get();
    const progress = currentX / dimensions.width;

    if (progress >= 0.45) {
      setIsRevealed(true);
      setAudioActive(true);
      animate(rpm, 8500, {
        duration: 0.6,
        onUpdate: (val) => setRpm(val),
        onComplete: () => {
          animate(rpm, 1200, { duration: 1.2, onUpdate: (val) => setRpm(val) });
        }
      });
      animate(dragX, dimensions.width, { type: 'spring', stiffness: 150, damping: 22 });
    } else {
      animate(dragX, 0, { type: 'spring', stiffness: 200, damping: 24 });
      setAudioActive(false);
      setRpm(1000);
    }
  };

  const carbonClipPath = useTransform(
    dragX,
    [0, dimensions.width],
    [
      `polygon(0px 0px, 100% 0px, 100% 100%, 0px 100%)`,
      `polygon(${dimensions.width}px 0px, 100% 0px, 100% 100%, ${dimensions.width}px 100%)`,
    ]
  );

  const resetReveal = () => {
    setIsRevealed(false);
    setAudioActive(false);
    setRevealProgress(0);
    setRpm(1000);
    animate(dragX, 0, { type: 'spring', stiffness: 180, damping: 22 });
  };

  const rpmColor = rpm > 7000 ? '#ef4444' : rpm > 5000 ? '#f59e0b' : '#10b981';

  return (
    <div
      ref={containerRef}
      className="relative w-full h-full min-h-screen bg-neutral-950 overflow-hidden select-none font-sans text-white"
    >
      <AudioController active={audioActive} progress={revealProgress} />

      {/* LAYER 1: 3D VIEWPORT CANVAS */}
      <div className="absolute inset-0 w-full h-full bg-neutral-950 flex items-center justify-center z-0">
        <Suspense fallback={<SuspenseMatrix />}>
          <Canvas
            shadows
            camera={{ position: [0, 1.4, 7.5], fov: 38 }}
            gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.3 }}
            className="absolute inset-0 w-full h-full"
          >
            <ambientLight intensity={2.0} />
            <directionalLight position={[10, 25, 10]} castShadow intensity={3.5} shadow-mapSize={[2048, 2048]} />
            <spotLight position={[0, 20, 5]} angle={0.7} penumbra={1} intensity={4.5} castShadow />
            <pointLight color="#10b981" intensity={6} position={[-4, 1.5, 4]} distance={25} />
            <pointLight color="#34d399" intensity={6} position={[4, 1.5, -4]} distance={25} />

            <Center>
              <CarModel revealProgress={revealProgress} isRevealed={isRevealed} />
            </Center>
            <GroundPlane />
          </Canvas>
        </Suspense>

        <div className="absolute inset-0 bg-gradient-to-t from-neutral-950 via-transparent to-neutral-950/50 opacity-90 pointer-events-none z-10" />

        {/* FLOATING HUD CONTENT CONTROL PANEL */}
        <div className="absolute inset-0 flex flex-col justify-between p-8 md:p-12 pointer-events-none z-20">
          <div className="flex justify-between items-start w-full">
            <div>
              <div className="text-emerald-500 font-mono text-xs tracking-[0.3em] uppercase mb-1">Squadra Corse // Performance Telemetry</div>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-wider uppercase text-neutral-100">
                ESSENZA <span className="text-emerald-500">SCV12</span>
              </h1>
            </div>
            <div className="text-right">
              <div className="text-neutral-500 font-mono text-xs tracking-wider uppercase">STATUS</div>
              <div className="text-emerald-400 font-mono text-sm font-bold flex items-center gap-2 justify-end">
                <span className={`w-2 h-2 rounded-full ${isRevealed ? 'bg-emerald-400 shadow-[0_0_8px_#10b981]' : 'bg-neutral-500'}`} />
                {isRevealed ? 'V12 ACTIVE' : 'LOCKED'}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 max-w-3xl">
            {[
              { label: 'ENGINE', value: 'V12 N/A' },
              { label: 'POWER', value: '830 HP' },
              { label: 'LIMIT', value: '40 UNITS' },
              { label: 'WEIGHT', value: '1,380 KG' },
            ].map((stat) => (
              <div key={stat.label} className="border-l border-emerald-500/30 pl-4 py-1">
                <div className="text-neutral-500 font-mono text-[9px] tracking-wider uppercase">{stat.label}</div>
                <div className="text-lg font-bold font-mono text-emerald-400">{stat.value}</div>
              </div>
            ))}
          </div>

          <div className="flex flex-col md:flex-row justify-between items-end gap-6 w-full">
            <div className="flex gap-8 items-center bg-black/70 border border-neutral-800/80 p-5 rounded-xl backdrop-blur-md">
              <div className="relative w-16 h-16 flex items-center justify-center">
                <svg className="absolute inset-0 w-full h-full transform -rotate-90">
                  <circle cx="32" cy="32" r="28" className="stroke-neutral-800" strokeWidth="3" fill="transparent" />
                  <motion.circle
                    cx="32"
                    cy="32"
                    r="28"
                    strokeWidth="3"
                    fill="transparent"
                    strokeDasharray={176}
                    stroke="#10b981"
                    style={{ strokeDashoffset: 176 - 176 * revealProgress }}
                  />
                </svg>
                <div className="text-center font-mono">
                  <div className="text-[9px] text-neutral-400">REVEAL</div>
                  <div className="text-sm font-bold text-emerald-400">{Math.round(revealProgress * 100)}%</div>
                </div>
              </div>

              <div>
                <div className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest mb-1">V12 Acoustic Telemetry</div>
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-extrabold font-mono transition-colors" style={{ color: rpmColor }}>
                    {Math.round(rpm).toLocaleString()}
                  </span>
                  <span className="text-emerald-500 font-mono text-xxs font-bold">RPM</span>
                </div>
                <div className="w-44 bg-neutral-800 h-1.5 rounded-full overflow-hidden mt-1.5 relative">
                  <motion.div
                    className="h-full rounded-full"
                    style={{
                      width: `${(rpm / 8500) * 100}%`,
                      background: rpm > 7000 ? '#ef4444' : rpm > 5000 ? '#f59e0b' : '#10b981',
                    }}
                  />
                </div>
              </div>
            </div>

            {isRevealed && (
              <motion.button
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                onClick={resetReveal}
                className="pointer-events-auto px-5 py-2.5 border border-emerald-500/50 bg-emerald-950/30 text-emerald-400 hover:bg-emerald-500 hover:text-black font-mono text-xs tracking-widest uppercase transition-all rounded-lg backdrop-blur-sm shadow-[0_0_15px_rgba(16,185,129,0.2)]"
              >
                ↺ Reset Reveal Cover
              </motion.button>
            )}
          </div>
        </div>
      </div>

      {/* LAYER 2: THE CARBON MASK LAYER OVERLAY */}
      <motion.div
        className="absolute inset-0 w-full h-full pointer-events-none z-30"
        style={{ clipPath: carbonClipPath }}
      >
        <div
          className="absolute inset-0 w-full h-full bg-neutral-900 shadow-[inset_0_0_100px_rgba(0,0,0,0.9)]"
          style={{ backgroundImage: `url(${carbonTexture})`, backgroundSize: '180px 180px' }}
        />
        <div className="absolute inset-0 bg-gradient-to-br from-neutral-950 via-neutral-900/95 to-black opacity-95" />
        <div className="absolute top-0 right-0 bottom-0 w-[2px] bg-gradient-to-b from-transparent via-emerald-500/40 to-transparent shadow-[0_0_10px_#10b981]" />

        <div className="absolute inset-0 flex flex-col justify-between p-8 md:p-12">
          <div>
            <div className="text-neutral-500 font-mono text-xs tracking-[0.4em] uppercase mb-2">Automobili Lamborghini // Hyper-car Showcase</div>
            <div className="h-[1px] w-24 bg-gradient-to-r from-neutral-800 to-transparent" />
          </div>

          <div className="text-center max-w-xl mx-auto my-auto flex flex-col items-center">
            <h2 className="text-3xl md:text-5xl font-light tracking-[0.2em] uppercase text-neutral-400 mb-2">ESSENZA</h2>
            <h3 className="text-5xl md:text-7xl font-extrabold tracking-[0.1em] text-white uppercase mb-6 bg-clip-text bg-gradient-to-r from-neutral-100 to-neutral-400">SCV12</h3>
            <p className="text-xs md:text-sm font-mono text-neutral-500 tracking-wider uppercase mb-8 max-w-md">A track-only hypercar limited to 40 units. Pure naturally aspirated V12 sound engine.</p>
            <div className="flex flex-col items-center gap-2">
              <motion.div style={{ opacity: swipeIndicatorOpacity }} className="text-emerald-500 font-mono text-xs tracking-[0.25em] uppercase font-bold">
                Swipe Slider Right to Unlock
              </motion.div>
            </div>
          </div>

          <div className="flex justify-between items-center text-neutral-600 font-mono text-[9px] tracking-widest uppercase">
            <div>[ CODE: 63_SQUADRA_CORSE ]</div>
            <div>[ MONOCOQUE: FULL CARBON FIBER ]</div>
          </div>
        </div>
      </motion.div>

      {/* LAYER 3: INTERACTIVE DRAG HANDLE */}
      <motion.div
        drag="x"
        _dragX={dragX}
        dragConstraints={{ left: 0, right: dimensions.width }}
        dragElastic={0}
        dragMomentum={false}
        onDragEnd={handleDragEnd}
        style={{ x: dragX }}
        className="absolute top-0 bottom-0 w-16 -ml-8 flex items-center justify-center pointer-events-auto z-50 cursor-grab active:cursor-grabbing"
      >
        <div className="h-full w-[2px] bg-gradient-to-b from-transparent via-emerald-500 to-transparent shadow-[0_0_10px_#10b981] flex items-center justify-center">
          <div className="absolute w-12 h-16 bg-neutral-900 border border-neutral-700 rounded-lg flex flex-col justify-center items-center shadow-[0_0_15px_black]">
            <div className="flex gap-1 mb-1">
              <span className="w-1 h-1 rounded-full bg-emerald-500" />
              <span className="w-1 h-1 rounded-full bg-emerald-500" />
            </div>
            <div className="text-emerald-400 text-xs font-bold font-mono">➔</div>
            <span className="text-[7px] font-mono tracking-widest text-neutral-500 uppercase mt-1">DRAG</span>
          </div>
        </div>
      </motion.div>
    </div>
  );
}