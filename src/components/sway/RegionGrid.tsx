/**
 * Region Grid Component
 *
 * Center panel showing the current preset's regions.
 * Regions are clickable to select and edit.
 */

import { useMemo } from 'react';
import clsx from 'clsx';
import { useSwayStore, useCurrentPreset, useCurrentLayout } from '../../stores/swayStore';
import type { RegionOptions } from '../../domain/sway-types';

interface RegionGridProps {
  className?: string;
}

export function RegionGrid({ className }: RegionGridProps) {
  const preset = useCurrentPreset();
  const layout = useCurrentLayout();
  const selectedRegionIndex = useSwayStore((state) => state.selectedRegionIndex);
  const selectRegion = useSwayStore((state) => state.selectRegion);
  const updatePresetName = useSwayStore((state) => state.updatePresetName);

  if (!preset || !layout) {
    return (
      <div className={clsx('bg-gray-800 rounded-lg p-8 text-center', className)}>
        <p className="text-gray-400">No preset selected</p>
      </div>
    );
  }

  const [cols, rows] = layout.dimensions;

  return (
    <div className={clsx('bg-gray-800 rounded-lg flex flex-col', className)}>
      {/* Header with preset name */}
      <div className="p-4 border-b border-gray-700 flex items-center gap-4">
        <span className="text-sm text-gray-400 uppercase tracking-wider">Preset Name</span>
        <input
          type="text"
          className="flex-1 bg-gray-700 border border-gray-600 rounded px-3 py-1.5 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
          value={preset.name}
          onChange={(e) => updatePresetName(e.target.value)}
        />
      </div>

      {/* Region grid */}
      <div className="flex-1 p-6 flex items-center justify-center">
        <div
          className="grid gap-2 w-full max-w-xl aspect-[4/3]"
          style={{
            gridTemplateColumns: `repeat(${cols}, 1fr)`,
            gridTemplateRows: `repeat(${rows}, 1fr)`,
          }}
        >
          {layout.regionOptions.map((region, index) => (
            <RegionCell
              key={index}
              index={index}
              region={region}
              isSelected={selectedRegionIndex === index}
              onClick={() => selectRegion(index)}
            />
          ))}
        </div>
      </div>

      {/* Footer with info */}
      <div className="p-3 border-t border-gray-700 text-sm text-gray-500 text-center">
        {layout.regions} regions • {cols}×{rows} grid
      </div>
    </div>
  );
}

// ============================================================================
// Region Cell
// ============================================================================

interface RegionCellProps {
  index: number;
  region: RegionOptions;
  isSelected: boolean;
  onClick: () => void;
}

function RegionCell({ index, region, isSelected, onClick }: RegionCellProps) {
  // Determine if region has any CC assignments
  const hasModulation = region.modX[0] !== -1 || region.modX[1] !== -1 ||
                        region.modY[0] !== -1 || region.modY[1] !== -1;

  // Calculate background color based on region's LED colors
  const bgColor = useMemo(() => {
    const { red, green, blue } = region.fromColor;
    return `rgba(${red}, ${green}, ${blue}, 0.3)`;
  }, [region.fromColor]);

  const borderColor = useMemo(() => {
    const { red, green, blue } = region.fromColor;
    return `rgba(${red}, ${green}, ${blue}, 0.6)`;
  }, [region.fromColor]);

  return (
    <button
      className={clsx(
        'relative rounded-lg transition-all',
        'flex items-center justify-center',
        'hover:scale-[1.02]',
        isSelected
          ? 'ring-2 ring-primary-400 ring-offset-2 ring-offset-gray-800'
          : ''
      )}
      style={{
        backgroundColor: bgColor,
        borderWidth: 2,
        borderColor: isSelected ? 'rgb(56, 189, 248)' : borderColor,
      }}
      onClick={onClick}
    >
      {/* Region label */}
      <span className="text-2xl font-bold text-gray-300">
        R{index + 1}
      </span>

      {/* Mode indicator */}
      <span className="absolute top-2 left-2 text-xs text-gray-400">
        {region.baseMode === 'Modulation' && 'MOD'}
        {region.baseMode === 'PlayNotes' && 'NOTE'}
        {region.baseMode === 'OnOff' && 'ON/OFF'}
      </span>

      {/* CC info */}
      {hasModulation && (
        <div className="absolute bottom-2 left-2 right-2 text-xs text-gray-400">
          {region.modX[0] !== -1 && <span className="mr-2">X:{region.modX[0]}</span>}
          {region.modY[0] !== -1 && <span>Y:{region.modY[0]}</span>}
        </div>
      )}
    </button>
  );
}
