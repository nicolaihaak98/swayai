/**
 * Device Library Component
 *
 * Browse, search, and manage the library of MIDI devices.
 * Supports adding devices manually or via import.
 */

import { useState, useMemo } from 'react';
import { Plus, Search, Upload, Trash2, Edit, Tag } from 'lucide-react';
import Fuse from 'fuse.js';
import clsx from 'clsx';
import type { Device } from '../../domain/types';
import { useDeviceStore } from '../../stores/deviceStore';
import { DEFAULT_SWAY_DEVICE, createSwayDevice } from '../../domain/sway-device';
import { importMidiRemote, readFileAsArrayBuffer } from '../../utils/midiremote';
import { Button } from '../common/Button';

interface DeviceLibraryProps {
  className?: string;
}

export function DeviceLibrary({ className }: DeviceLibraryProps) {
  const { devices, selectedDeviceId, selectDevice, addDevice, removeDevice } = useDeviceStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddMenu, setShowAddMenu] = useState(false);
  const [isImporting, setIsImporting] = useState(false);

  // Initialize with default Sway device if no devices exist
  const handleAddSway = () => {
    const swayDevice = createSwayDevice();
    addDevice(swayDevice);
    selectDevice(swayDevice.id);
    setShowAddMenu(false);
  };

  // Import .midiremote file
  const handleImportMidiremote = async (file: File) => {
    setIsImporting(true);
    try {
      const buffer = await readFileAsArrayBuffer(file);
      const result = await importMidiRemote(buffer);

      if (result.warnings.length > 0) {
        console.warn('Import warnings:', result.warnings);
      }

      addDevice(result.device);
      selectDevice(result.device.id);
    } catch (error) {
      console.error('Failed to import .midiremote:', error);
      alert(`Import failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      setIsImporting(false);
      setShowAddMenu(false);
    }
  };

  // Fuzzy search
  const filteredDevices = useMemo(() => {
    if (!searchQuery.trim()) return devices;

    const fuse = new Fuse(devices, {
      keys: ['name', 'manufacturer', 'tags', 'description'],
      threshold: 0.4,
    });

    return fuse.search(searchQuery).map((r) => r.item);
  }, [devices, searchQuery]);

  // Group devices by kind
  const devicesByKind = useMemo(() => {
    const groups: Record<string, Device[]> = {};
    for (const device of filteredDevices) {
      const kind = device.deviceKind || 'other';
      if (!groups[kind]) groups[kind] = [];
      groups[kind].push(device);
    }
    return groups;
  }, [filteredDevices]);

  const kindLabels: Record<string, string> = {
    controller: 'Controllers',
    synth: 'Synthesizers',
    fx: 'Effects',
    drum_machine: 'Drum Machines',
    sampler: 'Samplers',
    other: 'Other',
  };

  return (
    <div className={clsx('bg-gray-800 rounded-lg flex flex-col', className)}>
      {/* Header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-lg font-medium text-gray-100">Device Library</h2>
          <div className="relative">
            <Button
              variant="primary"
              size="sm"
              onClick={() => setShowAddMenu(!showAddMenu)}
            >
              <Plus className="w-4 h-4 mr-1" />
              Add
            </Button>

            {/* Add menu dropdown */}
            {showAddMenu && (
              <div className="absolute right-0 mt-2 w-56 bg-gray-700 rounded-lg shadow-lg border border-gray-600 py-2 z-10">
                <button
                  className="w-full px-4 py-2 text-left text-sm text-gray-100 hover:bg-gray-600"
                  onClick={handleAddSway}
                >
                  Add Sway Controller
                </button>
                <label className="w-full px-4 py-2 text-left text-sm text-gray-100 hover:bg-gray-600 cursor-pointer block">
                  Import .midiremote
                  <input
                    type="file"
                    accept=".midiremote"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportMidiremote(file);
                    }}
                  />
                </label>
                <button
                  className="w-full px-4 py-2 text-left text-sm text-gray-100 hover:bg-gray-600"
                  onClick={() => {
                    // TODO: Open manual device creation dialog
                    setShowAddMenu(false);
                  }}
                >
                  Create Empty Device
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search devices..."
            className="w-full bg-gray-700 border border-gray-600 rounded-lg pl-10 pr-4 py-2 text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
      </div>

      {/* Device List */}
      <div className="flex-1 overflow-y-auto p-2">
        {isImporting && (
          <div className="p-4 text-center text-gray-400">
            <div className="animate-spin w-6 h-6 border-2 border-primary-500 border-t-transparent rounded-full mx-auto mb-2" />
            Importing...
          </div>
        )}

        {filteredDevices.length === 0 && !isImporting && (
          <div className="p-4 text-center text-gray-400">
            {devices.length === 0 ? (
              <>
                <p className="mb-2">No devices yet</p>
                <Button variant="secondary" size="sm" onClick={handleAddSway}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Sway Controller
                </Button>
              </>
            ) : (
              <p>No devices match your search</p>
            )}
          </div>
        )}

        {Object.entries(devicesByKind).map(([kind, kindDevices]) => (
          <div key={kind} className="mb-4">
            <h3 className="px-2 py-1 text-xs font-medium text-gray-500 uppercase tracking-wider">
              {kindLabels[kind] || kind}
            </h3>
            {kindDevices.map((device) => (
              <DeviceListItem
                key={device.id}
                device={device}
                isSelected={device.id === selectedDeviceId}
                onSelect={() => selectDevice(device.id)}
                onDelete={() => {
                  if (confirm(`Delete "${device.name}"?`)) {
                    removeDevice(device.id);
                  }
                }}
              />
            ))}
          </div>
        ))}
      </div>

      {/* Footer with count */}
      <div className="p-2 border-t border-gray-700 text-sm text-gray-500 text-center">
        {filteredDevices.length} device{filteredDevices.length !== 1 ? 's' : ''}
      </div>
    </div>
  );
}

// ============================================================================
// Device List Item
// ============================================================================

interface DeviceListItemProps {
  device: Device;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

function DeviceListItem({ device, isSelected, onSelect, onDelete }: DeviceListItemProps) {
  return (
    <div
      className={clsx(
        'flex items-center gap-3 p-2 rounded-lg cursor-pointer transition-colors',
        isSelected ? 'bg-primary-900/50 border border-primary-700' : 'hover:bg-gray-700'
      )}
      onClick={onSelect}
    >
      {/* Device icon/image placeholder */}
      <div className="w-10 h-10 bg-gray-600 rounded-lg flex items-center justify-center flex-shrink-0">
        <span className="text-lg">
          {device.deviceKind === 'controller'
            ? '🎛️'
            : device.deviceKind === 'synth'
            ? '🎹'
            : device.deviceKind === 'fx'
            ? '🎚️'
            : '🎵'}
        </span>
      </div>

      {/* Device info */}
      <div className="flex-1 min-w-0">
        <h4 className="font-medium text-gray-100 truncate">{device.name}</h4>
        <p className="text-sm text-gray-400 truncate">
          {device.manufacturer || 'Unknown'} • {device.controls.length} controls
        </p>
      </div>

      {/* Tags */}
      {device.tags && device.tags.length > 0 && (
        <div className="hidden sm:flex gap-1">
          {device.tags.slice(0, 2).map((tag) => (
            <span
              key={tag}
              className="px-2 py-0.5 text-xs bg-gray-700 text-gray-300 rounded"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Delete button */}
      <button
        className="p-1 text-gray-500 hover:text-red-400 opacity-0 group-hover:opacity-100 transition-opacity"
        onClick={(e) => {
          e.stopPropagation();
          onDelete();
        }}
      >
        <Trash2 className="w-4 h-4" />
      </button>
    </div>
  );
}
