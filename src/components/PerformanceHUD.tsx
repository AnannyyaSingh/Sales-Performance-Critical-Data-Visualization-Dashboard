import React, { useEffect, useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import { Cpu, Zap, Activity } from 'lucide-react';

export function useFps() {
  const [fps, setFps] = useState(60);
  const frameCountRef = useRef(0);
  const lastTimeRef = useRef(performance.now());

  useEffect(() => {
    let animId: number;
    const loop = () => {
      frameCountRef.current++;
      const now = performance.now();
      const elapsed = now - lastTimeRef.current;
      
      if (elapsed >= 500) { // Update every 500ms for responsiveness
        const currentFps = Math.round((frameCountRef.current * 1000) / elapsed);
        // Clamp to max 60 fps for UI display clean values
        setFps(Math.min(currentFps, 60));
        frameCountRef.current = 0;
        lastTimeRef.current = now;
      }
      animId = requestAnimationFrame(loop);
    };
    animId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animId);
  }, []);

  return fps;
}

interface PerformanceHUDProps {
  reactRenderTime: number;
}

export const PerformanceHUD: React.FC<PerformanceHUDProps> = ({ reactRenderTime }) => {
  const fps = useFps();
  const { optimized, computationTime } = useStore();

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
      {/* Mode Card */}
      <div className={`p-4 rounded-2xl border transition-all duration-300 ${
        optimized 
          ? 'bg-green-50/50 dark:bg-green-950/20 border-green-200 dark:border-green-900/50 text-green-700 dark:text-green-400' 
          : 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400'
      }`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Dashboard Mode</span>
          <Cpu size={18} className={optimized ? '' : 'animate-bounce'} />
        </div>
        <p className="text-lg font-bold mt-1">
          {optimized ? 'Optimized (Web Worker)' : 'Unoptimized (Main Thread)'}
        </p>
      </div>

      {/* FPS Counter */}
      <div className={`p-4 rounded-2xl border transition-all duration-300 ${
        fps >= 50 
          ? 'bg-gray-50 dark:bg-gray-800/40 border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200' 
          : fps >= 30
            ? 'bg-amber-50/50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900/50 text-amber-700 dark:text-amber-400'
            : 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400'
      }`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Frames Per Second</span>
          <Activity size={18} className={fps < 30 ? 'animate-pulse' : ''} />
        </div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-2xl font-bold">{fps}</span>
          <span className="text-xs opacity-75">FPS</span>
        </div>
      </div>

      {/* Computation Time */}
      <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-800/40 border border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-85">Calculation Latency</span>
          <Zap size={18} />
        </div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-2xl font-bold">{computationTime.toFixed(1)}</span>
          <span className="text-xs opacity-75">ms</span>
        </div>
      </div>

      {/* Render Time */}
      <div className={`p-4 rounded-2xl border transition-all duration-300 ${
        reactRenderTime <= 80
          ? 'bg-gray-50 dark:bg-gray-800/40 border-gray-200 dark:border-gray-800 text-gray-800 dark:text-gray-200' 
          : 'bg-red-50/50 dark:bg-red-950/20 border-red-200 dark:border-red-900/50 text-red-700 dark:text-red-400'
      }`}>
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider opacity-85">DOM Rendering Time</span>
          <Zap size={18} className={reactRenderTime > 150 ? 'text-red-500 animate-pulse' : ''} />
        </div>
        <div className="flex items-baseline gap-1 mt-1">
          <span className="text-2xl font-bold">
            {reactRenderTime === 0 ? 'Calculating...' : reactRenderTime.toFixed(1)}
          </span>
          <span className="text-xs opacity-75">ms</span>
        </div>
      </div>
    </div>
  );
};
