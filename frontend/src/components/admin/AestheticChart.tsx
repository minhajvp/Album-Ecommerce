'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

interface DataPoint {
  label: string;
  revenue: number;
  orders_count: number;
}

interface AestheticChartProps {
  data: DataPoint[];
  type?: 'bar' | 'line';
}

export default function AestheticChart({ data = [], type = 'bar' }: AestheticChartProps) {
  const [activeTooltip, setActiveTooltip] = useState<{
    point: DataPoint;
    x: number;
    y: number;
    idx: number;
  } | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="h-64 w-full flex items-center justify-center text-xs text-neutral-400 border border-dashed border-luxury-border/30 bg-neutral-50/50">
        No sales data available for the selected range.
      </div>
    );
  }

  // Find max values for dynamic scaling
  const maxRevenue = Math.max(...data.map((d) => d.revenue), 100);
  const maxOrders = Math.max(...data.map((d) => d.orders_count), 5);

  const chartHeight = 220;
  const paddingX = 40;
  const paddingY = 20;
  
  return (
    <div className="relative w-full bg-white p-4 font-poppins">
      <div className="relative h-72 w-full overflow-visible">
        {/* Render Grid Lines */}
        <div className="absolute inset-0 flex flex-col justify-between text-[9px] text-neutral-400 select-none pb-8 pl-10 pointer-events-none">
          {[1, 0.75, 0.5, 0.25, 0].map((ratio, idx) => (
            <div key={idx} className="w-full flex items-center gap-3">
              <span className="w-8 text-right font-mono font-medium">
                {new Intl.NumberFormat('en-US', {
                  notation: 'compact',
                  compactDisplay: 'short',
                }).format(maxRevenue * ratio)}
              </span>
              <div className="flex-1 border-b border-luxury-border/10" />
            </div>
          ))}
        </div>

        {/* Dynamic Chart Area */}
        <div className="absolute inset-0 pl-12 pb-8 flex items-end justify-between gap-2 overflow-visible">
          {data.map((item, idx) => {
            // Calculations for Bar layout
            const heightPercent = (item.revenue / maxRevenue) * chartHeight;
            const barHeight = Math.max(heightPercent, 2); // Minimum 2px for visualization
            
            // Coordinates for Line layout
            const segmentWidthPercent = 100 / (data.length - 1 || 1);
            const lineX = `${idx * segmentWidthPercent}%`;
            const lineY = `${100 - (item.revenue / maxRevenue) * 100}%`;

            return (
              <div
                key={idx}
                className="relative flex-1 flex flex-col items-center group h-full justify-end cursor-pointer"
                onMouseEnter={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const containerRect = e.currentTarget.parentElement?.getBoundingClientRect();
                  const x = rect.left - (containerRect?.left || 0) + rect.width / 2;
                  const y = 140; // Pin y height relative to timeline card
                  setActiveTooltip({ point: item, x, y, idx });
                }}
                onMouseLeave={() => setActiveTooltip(null)}
              >
                {type === 'bar' ? (
                  // Bespoke Animated Bar
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: barHeight }}
                    transition={{ type: 'spring', stiffness: 80, damping: 15, delay: idx * 0.02 }}
                    className="w-full max-w-[28px] bg-gradient-to-t from-gold/5 via-gold/40 to-gold border border-gold/60 relative overflow-hidden shadow-sm group-hover:border-gold group-hover:to-gold-dark transition-all duration-300"
                  >
                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
                  </motion.div>
                ) : (
                  // Custom Interactive Dot for Line Chart
                  <div className="absolute w-full h-full inset-0 pointer-events-none overflow-visible">
                    <motion.div
                      initial={{ scale: 0, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: idx * 0.02 }}
                      style={{ left: lineX, top: lineY }}
                      className="absolute -translate-x-1/2 -translate-y-1/2 w-2 h-2 rounded-full border border-gold bg-white group-hover:scale-150 group-hover:bg-gold transition-all duration-300 z-20"
                    />
                  </div>
                )}

                {/* Timeline X-Axis label */}
                <span className="absolute bottom-[-24px] text-[9px] text-neutral-400 font-semibold truncate max-w-full text-center tracking-wider">
                  {item.label}
                </span>
              </div>
            );
          })}

          {/* SVG Line path for Line Layout */}
          {type === 'line' && data.length > 1 && (
            <svg className="absolute inset-0 w-full h-full pointer-events-none overflow-visible z-10 pl-12 pr-6" style={{ height: 'calc(100% - 32px)' }}>
              <defs>
                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#BA9A73" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="#BA9A73" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              
              {/* Line path */}
              <motion.path
                initial={{ pathLength: 0 }}
                animate={{ pathLength: 1 }}
                transition={{ duration: 1.2, ease: 'easeInOut' }}
                d={data.map((d, i) => {
                  const x = `${(i / (data.length - 1)) * 100}%`;
                  const y = `${100 - (d.revenue / maxRevenue) * 100}%`;
                  return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                }).join(' ')}
                fill="none"
                stroke="#BA9A73"
                strokeWidth="2"
                style={{ vectorEffect: 'non-scaling-stroke' }}
              />
              
              {/* Gradient Area Fill */}
              <motion.path
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.8, delay: 0.4 }}
                d={`${data.map((d, i) => {
                  const x = `${(i / (data.length - 1)) * 100}%`;
                  const y = `${100 - (d.revenue / maxRevenue) * 100}%`;
                  return `${i === 0 ? 'M' : 'L'} ${x} ${y}`;
                }).join(' ')} L 100% 100% L 0% 100% Z`}
                fill="url(#chartGradient)"
              />
            </svg>
          )}
        </div>
      </div>

      {/* Floating Interactive Tooltip */}
      <AnimatePresence>
        {activeTooltip && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 10 }}
            transition={{ duration: 0.15 }}
            style={{
              left: activeTooltip.x,
              top: activeTooltip.y,
            }}
            className="absolute -translate-x-1/2 -translate-y-full mt-[-8px] bg-charcoal/95 text-white p-3 rounded-none border border-luxury-border/30 shadow-xl backdrop-blur-md pointer-events-none z-30 min-w-[130px] space-y-1 animate-fadeIn"
          >
            <div className="text-[9px] uppercase tracking-wider text-neutral-400 font-bold">
              {activeTooltip.point.label}
            </div>
            <div className="text-xs font-semibold text-gold">
              KD {new Intl.NumberFormat('en-US', { minimumFractionDigits: 3 }).format(activeTooltip.point.revenue)}
            </div>
            <div className="text-[9px] text-neutral-300 font-medium">
              Orders: <span className="text-white font-bold">{activeTooltip.point.orders_count}</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
