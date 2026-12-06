import { motion } from 'framer-motion';
import { cn } from './Card';

interface ProgressBarProps {
  progress: number;
  label?: string;
  className?: string;
  color?: string;
}

export function ProgressBar({ progress, label, className, color = 'bg-primary' }: ProgressBarProps) {
  const safeProgress = Math.min(100, Math.max(0, progress));
  
  return (
    <div className={cn("w-full", className)}>
      {label && (
        <div className="flex justify-between items-center mb-2">
          <span className="text-sm font-medium text-textMain">{label}</span>
          <span className="text-sm font-bold text-textSecondary">{safeProgress}%</span>
        </div>
      )}
      <div className="h-3 w-full bg-gray-200 rounded-full overflow-hidden">
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${safeProgress}%` }}
          transition={{ duration: 0.5, ease: "easeInOut" }}
          className={cn("h-full rounded-full", color)}
        />
      </div>
    </div>
  );
}
