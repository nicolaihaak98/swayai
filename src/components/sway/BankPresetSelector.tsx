/**
 * Bank/Preset Selector Component
 *
 * Bottom bar for selecting banks (1-6) and presets within each bank.
 */

import { ChevronUp, ChevronDown } from 'lucide-react';
import clsx from 'clsx';
import { useSwayStore } from '../../stores/swayStore';

interface BankPresetSelectorProps {
  className?: string;
}

export function BankPresetSelector({ className }: BankPresetSelectorProps) {
  const project = useSwayStore((state) => state.project);
  const selectBank = useSwayStore((state) => state.selectBank);
  const selectPreset = useSwayStore((state) => state.selectPreset);

  const { selectedBankIndex, selectedPresetIndex } = project;
  const currentBank = project.banks[selectedBankIndex];
  const maxPresets = currentBank?.presets.length || 6;

  const handlePresetUp = () => {
    if (selectedPresetIndex < maxPresets - 1) {
      selectPreset(selectedPresetIndex + 1);
    }
  };

  const handlePresetDown = () => {
    if (selectedPresetIndex > 0) {
      selectPreset(selectedPresetIndex - 1);
    }
  };

  return (
    <div className={clsx(
      'bg-gray-800 border-t border-gray-700 px-6 py-4',
      'flex items-center justify-center gap-8',
      className
    )}>
      {/* Bank buttons */}
      <div className="flex items-center gap-2">
        {project.banks.map((_, index) => (
          <button
            key={index}
            className={clsx(
              'w-12 h-12 rounded-full text-lg font-medium transition-all',
              'border-2',
              selectedBankIndex === index
                ? 'bg-primary-900 border-primary-500 text-primary-300'
                : 'bg-gray-900 border-gray-600 text-gray-400 hover:border-gray-500'
            )}
            onClick={() => selectBank(index)}
          >
            {index + 1}
          </button>
        ))}
      </div>

      {/* Preset selector */}
      <div className="flex items-center gap-2">
        <div className="flex flex-col items-center">
          <button
            className="text-gray-400 hover:text-gray-200 disabled:opacity-30"
            onClick={handlePresetUp}
            disabled={selectedPresetIndex >= maxPresets - 1}
          >
            <ChevronUp className="w-5 h-5" />
          </button>

          <div className={clsx(
            'w-12 h-12 rounded-full flex items-center justify-center',
            'bg-gray-900 border-2 border-gray-600 text-lg font-medium text-gray-300'
          )}>
            {selectedPresetIndex + 1}
          </div>

          <button
            className="text-gray-400 hover:text-gray-200 disabled:opacity-30"
            onClick={handlePresetDown}
            disabled={selectedPresetIndex <= 0}
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Current preset name display */}
      <div className="text-sm text-gray-400">
        <span className="text-gray-500">Bank {selectedBankIndex + 1} / </span>
        <span className="text-gray-300">
          {currentBank?.presets[selectedPresetIndex]?.name || `Preset ${selectedPresetIndex + 1}`}
        </span>
      </div>
    </div>
  );
}
