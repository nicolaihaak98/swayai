/**
 * Region Settings Component
 *
 * Right panel for editing the selected region's MIDI configuration.
 * Matches the "MODULATION SETTINGS" panel in the official Sway software.
 */

import { X } from 'lucide-react';
import clsx from 'clsx';
import { useSwayStore, useSelectedRegion } from '../../stores/swayStore';
import type { RegionOptions } from '../../domain/sway-types';

interface RegionSettingsProps {
  className?: string;
}

export function RegionSettings({ className }: RegionSettingsProps) {
  const selectedRegionIndex = useSwayStore((state) => state.selectedRegionIndex);
  const region = useSelectedRegion();
  const selectRegion = useSwayStore((state) => state.selectRegion);
  const updateRegionModX = useSwayStore((state) => state.updateRegionModX);
  const updateRegionModY = useSwayStore((state) => state.updateRegionModY);
  const updateRegionChannelX = useSwayStore((state) => state.updateRegionChannelX);
  const updateRegionChannelY = useSwayStore((state) => state.updateRegionChannelY);
  const updateRegionMode = useSwayStore((state) => state.updateRegionMode);
  const updateRegionOptions = useSwayStore((state) => state.updateRegionOptions);

  if (selectedRegionIndex === null || !region) {
    return (
      <div className={clsx('bg-gray-800 rounded-lg p-6 text-center', className)}>
        <p className="text-gray-400">Select a region to edit</p>
      </div>
    );
  }

  return (
    <div className={clsx('bg-gray-800 rounded-lg flex flex-col', className)}>
      {/* Header */}
      <div className="p-4 border-b border-gray-700 flex items-center justify-between">
        <div>
          <span className="text-sm text-gray-400">GENERAL</span>
          <h3 className="text-lg font-medium text-primary-400">MODULATION SETTINGS</h3>
        </div>
        <button
          className="text-gray-400 hover:text-gray-200"
          onClick={() => selectRegion(null)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-6">
        {/* Mode selector */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">Mode</label>
          <select
            className="w-full bg-gray-700 border border-gray-600 rounded px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={region.baseMode}
            onChange={(e) => updateRegionMode(selectedRegionIndex, e.target.value as RegionOptions['baseMode'])}
          >
            <option value="Modulation">Modulation</option>
            <option value="PlayNotes">Play Notes</option>
            <option value="OnOff">On/Off</option>
          </select>
        </div>

        {/* First Hand Settings */}
        <HandSettings
          label="First Hand"
          modX={region.modX[0]}
          modY={region.modY[0]}
          channelX={region.channelX[0]}
          channelY={region.channelY[0]}
          onModXChange={(cc) => updateRegionModX(selectedRegionIndex, 0, cc)}
          onModYChange={(cc) => updateRegionModY(selectedRegionIndex, 0, cc)}
          onChannelXChange={(ch) => updateRegionChannelX(selectedRegionIndex, 0, ch)}
          onChannelYChange={(ch) => updateRegionChannelY(selectedRegionIndex, 0, ch)}
        />

        {/* Link Hands toggle */}
        <div className="flex items-center justify-between py-2">
          <span className="text-sm text-gray-300">Link Hands</span>
          <button
            className={clsx(
              'w-10 h-6 rounded-full transition-colors relative',
              region.modX[0] === region.modX[1] && region.modY[0] === region.modY[1]
                ? 'bg-primary-500'
                : 'bg-gray-600'
            )}
            onClick={() => {
              // When linking, copy first hand values to second hand
              updateRegionModX(selectedRegionIndex, 1, region.modX[0]);
              updateRegionModY(selectedRegionIndex, 1, region.modY[0]);
              updateRegionChannelX(selectedRegionIndex, 1, region.channelX[0]);
              updateRegionChannelY(selectedRegionIndex, 1, region.channelY[0]);
            }}
          >
            <span
              className={clsx(
                'absolute top-1 w-4 h-4 bg-white rounded-full transition-transform',
                region.modX[0] === region.modX[1] ? 'left-5' : 'left-1'
              )}
            />
          </button>
        </div>

        {/* Second Hand Settings */}
        <HandSettings
          label="Second Hand"
          modX={region.modX[1]}
          modY={region.modY[1]}
          channelX={region.channelX[1]}
          channelY={region.channelY[1]}
          onModXChange={(cc) => updateRegionModX(selectedRegionIndex, 1, cc)}
          onModYChange={(cc) => updateRegionModY(selectedRegionIndex, 1, cc)}
          onChannelXChange={(ch) => updateRegionChannelX(selectedRegionIndex, 1, ch)}
          onChannelYChange={(ch) => updateRegionChannelY(selectedRegionIndex, 1, ch)}
        />

        {/* Additional options */}
        <div className="space-y-3 pt-4 border-t border-gray-700">
          <CheckboxOption
            label="Beat-Stutter"
            checked={false}
            onChange={() => {}}
            disabled
          />
          <CheckboxOption
            label="Invert Horizontal Axis"
            checked={region.invertAxial}
            onChange={(checked) => updateRegionOptions(selectedRegionIndex, { invertAxial: checked })}
          />
          <CheckboxOption
            label="Clear CC on Release"
            checked={region.zeroMod}
            onChange={(checked) => updateRegionOptions(selectedRegionIndex, { zeroMod: checked })}
          />
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Hand Settings (First Hand / Second Hand)
// ============================================================================

interface HandSettingsProps {
  label: string;
  modX: number;
  modY: number;
  channelX: number;
  channelY: number;
  onModXChange: (cc: number) => void;
  onModYChange: (cc: number) => void;
  onChannelXChange: (channel: number) => void;
  onChannelYChange: (channel: number) => void;
}

function HandSettings({
  label,
  modX,
  modY,
  channelX,
  channelY,
  onModXChange,
  onModYChange,
  onChannelXChange,
  onChannelYChange,
}: HandSettingsProps) {
  return (
    <div className="space-y-3">
      <h4 className="text-sm font-medium text-gray-300">{label}</h4>

      {/* Horizontal (X) */}
      <div className="space-y-1">
        <span className="text-xs text-gray-500">Horizontal</span>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs text-gray-500">CC</label>
            <input
              type="number"
              min={-1}
              max={127}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-gray-100 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              value={modX}
              onChange={(e) => onModXChange(parseInt(e.target.value) || -1)}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-gray-500">Channel</label>
            <input
              type="number"
              min={1}
              max={16}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-gray-100 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              value={channelX + 1}
              onChange={(e) => onChannelXChange((parseInt(e.target.value) || 1) - 1)}
            />
          </div>
        </div>
      </div>

      {/* Vertical (Y) */}
      <div className="space-y-1">
        <span className="text-xs text-gray-500">Vertical</span>
        <div className="flex gap-2">
          <div className="flex-1">
            <label className="text-xs text-gray-500">CC</label>
            <input
              type="number"
              min={-1}
              max={127}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-gray-100 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              value={modY}
              onChange={(e) => onModYChange(parseInt(e.target.value) || -1)}
            />
          </div>
          <div className="flex-1">
            <label className="text-xs text-gray-500">Channel</label>
            <input
              type="number"
              min={1}
              max={16}
              className="w-full bg-gray-700 border border-gray-600 rounded px-2 py-1 text-gray-100 text-sm focus:outline-none focus:ring-1 focus:ring-primary-500"
              value={channelY + 1}
              onChange={(e) => onChannelYChange((parseInt(e.target.value) || 1) - 1)}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Checkbox Option
// ============================================================================

interface CheckboxOptionProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

function CheckboxOption({ label, checked, onChange, disabled }: CheckboxOptionProps) {
  return (
    <label className={clsx(
      'flex items-center justify-between cursor-pointer',
      disabled && 'opacity-50 cursor-not-allowed'
    )}>
      <span className="text-sm text-gray-300">{label}</span>
      <input
        type="checkbox"
        className="w-4 h-4 rounded bg-gray-700 border-gray-600 text-primary-500 focus:ring-primary-500"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
        disabled={disabled}
      />
    </label>
  );
}
