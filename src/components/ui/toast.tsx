import React from 'react';
import { useStore } from '../../store';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export function Toast() {
  const toast = useStore(state => state.toast);

  return (
    <AnimatePresence>
      {toast && toast.visible && (
        <div className="fixed inset-0 flex items-center justify-center z-[100] pointer-events-none">
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="bg-gray-900/90 backdrop-blur-md text-white px-6 py-3 rounded-2xl shadow-2xl border border-white/10 flex items-center space-x-3"
          >
            <div className="w-2 h-2 rounded-full bg-theme-400 animate-pulse" />
            <span className="text-sm font-bold tracking-tight">{toast.message}</span>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
