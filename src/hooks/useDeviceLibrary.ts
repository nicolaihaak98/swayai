/**
 * useDeviceLibrary Hook
 *
 * React hook for accessing and managing the device library.
 * Provides reactive state and CRUD operations.
 */

import { useLiveQuery } from 'dexie-react-hooks';
import { useCallback, useEffect, useState } from 'react';
import {
  db,
  addDevice,
  getDevice,
  getAllDevices,
  updateDevice,
  deleteDevice,
  addParameter,
  addParameters,
  getParameter,
  getDeviceParameters,
  updateParameter,
  deleteParameter,
  searchDevices,
  searchParameters,
  getRecommendedParameters,
  importDevice,
  importDeviceTemplate,
  exportDevice,
  exportLibrary,
  importLibrary,
  loadSeedTemplates,
  initializeLibrary,
  createBackup,
} from '../services/deviceLibraryDb';
import type {
  LibraryDevice,
  MidiParameter,
  DeviceTemplate,
  LibraryExport,
} from '../domain/device-library-types';
import { generateDeviceOverview, isAIAvailable } from '../services/geminiService';

// ============================================================================
// Hook Return Type
// ============================================================================

export interface UseDeviceLibraryReturn {
  // Reactive state
  devices: LibraryDevice[] | undefined;
  isLoading: boolean;
  isInitialized: boolean;

  // Device operations
  addDevice: typeof addDevice;
  getDevice: typeof getDevice;
  updateDevice: typeof updateDevice;
  deleteDevice: typeof deleteDevice;

  // Parameter operations
  addParameter: typeof addParameter;
  addParameters: typeof addParameters;
  getParameter: typeof getParameter;
  getDeviceParameters: typeof getDeviceParameters;
  updateParameter: typeof updateParameter;
  deleteParameter: typeof deleteParameter;

  // Query operations
  searchDevices: typeof searchDevices;
  searchParameters: typeof searchParameters;
  getRecommendedParameters: typeof getRecommendedParameters;

  // Import/Export
  importDevice: typeof importDevice;
  importDeviceTemplate: typeof importDeviceTemplate;
  exportDevice: typeof exportDevice;
  exportLibrary: typeof exportLibrary;
  importLibrary: typeof importLibrary;

  // Seed templates
  loadSeedTemplates: typeof loadSeedTemplates;

  // Utilities
  downloadDeviceAsJson: (deviceId: number, filename?: string) => Promise<void>;
  downloadLibraryAsJson: (filename?: string) => Promise<void>;
  importFromFile: (file: File) => Promise<{ success: boolean; error?: string }>;

  // AI Features
  importDeviceWithAI: (template: DeviceTemplate) => Promise<{ deviceId: number; aiOverviewGenerated: boolean }>;
  generateOverviewForDevice: (deviceId: number) => Promise<boolean>;
}

// ============================================================================
// Hook Implementation
// ============================================================================

export function useDeviceLibrary(): UseDeviceLibraryReturn {
  const [isInitialized, setIsInitialized] = useState(false);

  // Reactive query for all devices
  const devices = useLiveQuery(() => db.devices.toArray(), []);

  // Initialize on mount
  useEffect(() => {
    initializeLibrary(true)
      .then(({ initialized }) => {
        setIsInitialized(initialized);
      })
      .catch(err => {
        console.error('Failed to initialize device library:', err);
        setIsInitialized(false);
      });
  }, []);

  // Auto-backup when devices change
  useEffect(() => {
    if (devices && devices.length > 0) {
      createBackup();
    }
  }, [devices]);

  // Download a single device as JSON
  const downloadDeviceAsJson = useCallback(async (
    deviceId: number,
    filename?: string
  ): Promise<void> => {
    const template = await exportDevice(deviceId);
    if (!template) {
      throw new Error('Device not found');
    }

    const json = JSON.stringify(template, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const name = filename || `${template.device.manufacturer}-${template.device.name}`
      .toLowerCase()
      .replace(/\s+/g, '-')
      .replace(/[^a-z0-9-]/g, '') + '.json';

    const a = document.createElement('a');
    a.href = url;
    a.download = name;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  // Download entire library as JSON
  const downloadLibraryAsJson = useCallback(async (
    filename: string = 'swayai-device-library.json'
  ): Promise<void> => {
    const backup = await exportLibrary();
    const json = JSON.stringify(backup, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);

    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, []);

  // Import from file
  const importFromFile = useCallback(async (
    file: File
  ): Promise<{ success: boolean; error?: string }> => {
    try {
      const text = await file.text();
      const data = JSON.parse(text);

      // Detect format: DeviceTemplate or LibraryExport
      if ('device' in data && 'parameters' in data) {
        // Single device template
        await importDeviceTemplate(data as DeviceTemplate);
        return { success: true };
      } else if ('devices' in data && 'version' in data) {
        // Full library export
        await importLibrary(data as LibraryExport, true);
        return { success: true };
      } else {
        return { success: false, error: 'Unknown file format' };
      }
    } catch (err) {
      return {
        success: false,
        error: err instanceof Error ? err.message : 'Failed to parse file',
      };
    }
  }, []);

  // Import device with AI-generated overview
  const importDeviceWithAI = useCallback(async (
    template: DeviceTemplate
  ): Promise<{ deviceId: number; aiOverviewGenerated: boolean }> => {
    // First, import the device normally
    const deviceId = await importDeviceTemplate(template);

    // If AI is available and no description exists, generate one
    let aiOverviewGenerated = false;
    if (isAIAvailable() && !template.device.description) {
      const overview = await generateDeviceOverview(
        template.device.name,
        template.device.manufacturer,
        template.device.deviceType
      );

      if (overview) {
        await updateDevice(deviceId, { description: overview });
        aiOverviewGenerated = true;
      }
    }

    return { deviceId, aiOverviewGenerated };
  }, []);

  // Generate AI overview for an existing device
  const generateOverviewForDevice = useCallback(async (
    deviceId: number
  ): Promise<boolean> => {
    if (!isAIAvailable()) return false;

    const device = await getDevice(deviceId);
    if (!device) return false;

    const overview = await generateDeviceOverview(
      device.name,
      device.manufacturer,
      device.deviceType
    );

    if (overview) {
      await updateDevice(deviceId, { description: overview });
      return true;
    }

    return false;
  }, []);

  return {
    // State
    devices,
    isLoading: devices === undefined,
    isInitialized,

    // Device operations
    addDevice,
    getDevice,
    updateDevice,
    deleteDevice,

    // Parameter operations
    addParameter,
    addParameters,
    getParameter,
    getDeviceParameters,
    updateParameter,
    deleteParameter,

    // Query operations
    searchDevices,
    searchParameters,
    getRecommendedParameters,

    // Import/Export
    importDevice,
    importDeviceTemplate,
    exportDevice,
    exportLibrary,
    importLibrary,

    // Seed templates
    loadSeedTemplates,

    // Utilities
    downloadDeviceAsJson,
    downloadLibraryAsJson,
    importFromFile,

    // AI Features
    importDeviceWithAI,
    generateOverviewForDevice,
  };
}

// ============================================================================
// Hook for a single device's parameters (reactive)
// ============================================================================

export function useDeviceParameters(deviceId: number | null) {
  const parameters = useLiveQuery(
    () => deviceId !== null ? db.parameters.where('deviceId').equals(deviceId).toArray() : [],
    [deviceId]
  );

  return {
    parameters: parameters || [],
    isLoading: parameters === undefined,
  };
}

// ============================================================================
// Hook for recommended parameters (reactive)
// ============================================================================

export function useRecommendedParameters(deviceId: number | null) {
  const parameters = useLiveQuery(
    () => deviceId !== null
      ? db.parameters
          .where('deviceId')
          .equals(deviceId)
          .and(p => p.recommended === true)
          .toArray()
          .then(params => params.sort((a, b) => (a.recommendedOrder || 999) - (b.recommendedOrder || 999)))
      : [],
    [deviceId]
  );

  return {
    parameters: parameters || [],
    isLoading: parameters === undefined,
  };
}

// ============================================================================
// Hook for device count
// ============================================================================

export function useDeviceCount() {
  const count = useLiveQuery(() => db.devices.count(), []);
  return count ?? 0;
}
