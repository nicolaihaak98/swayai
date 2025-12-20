/**
 * Device Library Database (IndexedDB via Dexie)
 *
 * Provides persistent storage for the device library using IndexedDB.
 * Following the faderfox-ec4-extended patterns for reliability.
 */

import Dexie, { type EntityTable } from 'dexie';
import type {
  LibraryDevice,
  MidiParameter,
  DeviceTemplate,
  LibraryExport,
  TemplateIndex,
} from '../domain/device-library-types';

// ============================================================================
// Database Class
// ============================================================================

class DeviceLibraryDB extends Dexie {
  devices!: EntityTable<LibraryDevice, 'id'>;
  parameters!: EntityTable<MidiParameter, 'id'>;

  constructor() {
    super('swayai-device-library');

    // Schema with indexes for efficient querying
    this.version(1).stores({
      // Multi-entry index on 'tags' (*) allows searching by individual tags
      devices: '++id, name, manufacturer, deviceType, *tags, createdAt, updatedAt',
      // Indexed by deviceId for fast foreign key lookups
      parameters: '++id, deviceId, name, type, number, channel, category, recommended',
    });
  }
}

// Singleton database instance
export const db = new DeviceLibraryDB();

// ============================================================================
// CRUD Operations - Devices
// ============================================================================

export async function addDevice(
  device: Omit<LibraryDevice, 'id'>
): Promise<number> {
  const now = Date.now();
  return db.devices.add({
    ...device,
    createdAt: device.createdAt || now,
    updatedAt: now,
  });
}

export async function getDevice(id: number): Promise<LibraryDevice | undefined> {
  return db.devices.get(id);
}

export async function getAllDevices(): Promise<LibraryDevice[]> {
  return db.devices.toArray();
}

export async function updateDevice(
  id: number,
  updates: Partial<LibraryDevice>
): Promise<number> {
  return db.devices.update(id, {
    ...updates,
    updatedAt: Date.now(),
  });
}

export async function deleteDevice(id: number): Promise<void> {
  // Cascade delete: remove device and all its parameters
  await db.transaction('rw', db.devices, db.parameters, async () => {
    await db.parameters.where('deviceId').equals(id).delete();
    await db.devices.delete(id);
  });
}

// ============================================================================
// CRUD Operations - Parameters
// ============================================================================

export async function addParameter(
  parameter: Omit<MidiParameter, 'id'>
): Promise<number> {
  return db.parameters.add(parameter);
}

export async function addParameters(
  deviceId: number,
  parameters: Omit<MidiParameter, 'id' | 'deviceId'>[]
): Promise<number[]> {
  const paramsWithDeviceId = parameters.map(p => ({
    ...p,
    deviceId,
  }));
  return db.parameters.bulkAdd(paramsWithDeviceId, { allKeys: true }) as Promise<number[]>;
}

export async function getParameter(id: number): Promise<MidiParameter | undefined> {
  return db.parameters.get(id);
}

export async function getDeviceParameters(deviceId: number): Promise<MidiParameter[]> {
  return db.parameters.where('deviceId').equals(deviceId).toArray();
}

export async function updateParameter(
  id: number,
  updates: Partial<MidiParameter>
): Promise<number> {
  return db.parameters.update(id, updates);
}

export async function deleteParameter(id: number): Promise<void> {
  await db.parameters.delete(id);
}

export async function deleteDeviceParameters(deviceId: number): Promise<number> {
  return db.parameters.where('deviceId').equals(deviceId).delete();
}

// ============================================================================
// Query Operations
// ============================================================================

export async function searchDevices(query: string): Promise<LibraryDevice[]> {
  const lowerQuery = query.toLowerCase();
  const devices = await db.devices.toArray();

  return devices.filter(device =>
    device.name.toLowerCase().includes(lowerQuery) ||
    device.manufacturer.toLowerCase().includes(lowerQuery) ||
    device.model?.toLowerCase().includes(lowerQuery) ||
    device.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
  );
}

export async function searchParameters(
  deviceId: number,
  query?: string,
  filters?: {
    type?: MidiParameter['type'];
    channel?: number;
    category?: string;
  }
): Promise<MidiParameter[]> {
  let collection = db.parameters.where('deviceId').equals(deviceId);
  let params = await collection.toArray();

  // Apply filters
  if (filters?.type) {
    params = params.filter(p => p.type === filters.type);
  }
  if (filters?.channel) {
    params = params.filter(p => p.channel === filters.channel);
  }
  if (filters?.category) {
    params = params.filter(p => p.category === filters.category);
  }

  // Apply text search
  if (query) {
    const lowerQuery = query.toLowerCase();
    params = params.filter(p =>
      p.name.toLowerCase().includes(lowerQuery) ||
      p.category?.toLowerCase().includes(lowerQuery) ||
      p.description?.toLowerCase().includes(lowerQuery)
    );
  }

  return params;
}

export async function getRecommendedParameters(
  deviceId: number
): Promise<MidiParameter[]> {
  const params = await db.parameters
    .where('deviceId')
    .equals(deviceId)
    .and(p => p.recommended === true)
    .toArray();

  // Sort by recommendedOrder
  return params.sort((a, b) => (a.recommendedOrder || 999) - (b.recommendedOrder || 999));
}

export async function getParameterByNumber(
  deviceId: number,
  type: MidiParameter['type'],
  number: number,
  channel: number
): Promise<MidiParameter | undefined> {
  return db.parameters
    .where('deviceId')
    .equals(deviceId)
    .and(p => p.type === type && p.number === number && p.channel === channel)
    .first();
}

export async function getDevicesByType(
  deviceType: LibraryDevice['deviceType']
): Promise<LibraryDevice[]> {
  return db.devices.where('deviceType').equals(deviceType).toArray();
}

// ============================================================================
// Import/Export Operations
// ============================================================================

export async function importDevice(
  deviceData: Omit<LibraryDevice, 'id' | 'createdAt' | 'updatedAt'>,
  parameters: Omit<MidiParameter, 'id' | 'deviceId'>[]
): Promise<number> {
  return db.transaction('rw', db.devices, db.parameters, async () => {
    // Check for existing device with same name and manufacturer
    const existing = await db.devices
      .where('name')
      .equals(deviceData.name)
      .and(d => d.manufacturer === deviceData.manufacturer)
      .first();

    if (existing) {
      // Update existing device and replace parameters
      await updateDevice(existing.id!, deviceData);
      await deleteDeviceParameters(existing.id!);
      await addParameters(existing.id!, parameters);
      return existing.id!;
    } else {
      // Create new device
      const deviceId = await addDevice({
        ...deviceData,
        createdAt: Date.now(),
        updatedAt: Date.now(),
      });
      await addParameters(deviceId, parameters);
      return deviceId;
    }
  });
}

export async function importDeviceTemplate(template: DeviceTemplate): Promise<number> {
  return importDevice(template.device, template.parameters);
}

export async function exportDevice(deviceId: number): Promise<DeviceTemplate | null> {
  const device = await getDevice(deviceId);
  if (!device) return null;

  const parameters = await getDeviceParameters(deviceId);

  // Remove internal IDs for export
  const { id: _id, createdAt: _ca, updatedAt: _ua, ...deviceData } = device;
  const paramData = parameters.map(({ id: _id, deviceId: _did, ...p }) => p);

  return {
    device: deviceData,
    parameters: paramData,
  };
}

export async function exportLibrary(): Promise<LibraryExport> {
  const devices = await getAllDevices();
  const parameters = await db.parameters.toArray();

  return {
    version: '1.0.0',
    exportedAt: Date.now(),
    devices,
    parameters,
  };
}

export async function importLibrary(
  backup: LibraryExport,
  merge: boolean = false
): Promise<{ devicesImported: number; parametersImported: number }> {
  return db.transaction('rw', db.devices, db.parameters, async () => {
    if (!merge) {
      // Clear existing data
      await db.devices.clear();
      await db.parameters.clear();
    }

    // Import devices
    const deviceIdMap = new Map<number, number>(); // old ID -> new ID

    for (const device of backup.devices) {
      const { id: oldId, ...deviceData } = device;
      const newId = await addDevice(deviceData);
      if (oldId !== undefined) {
        deviceIdMap.set(oldId, newId);
      }
    }

    // Import parameters with updated deviceId references
    let parametersImported = 0;
    for (const param of backup.parameters) {
      const { id: _id, deviceId: oldDeviceId, ...paramData } = param;
      const newDeviceId = deviceIdMap.get(oldDeviceId) || oldDeviceId;

      // Verify device exists
      const deviceExists = await db.devices.get(newDeviceId);
      if (deviceExists) {
        await addParameter({ ...paramData, deviceId: newDeviceId });
        parametersImported++;
      }
    }

    return {
      devicesImported: backup.devices.length,
      parametersImported,
    };
  });
}

// ============================================================================
// Seed Templates
// ============================================================================

export async function loadSeedTemplates(
  templateIds?: string[]
): Promise<{ loaded: number; skipped: number }> {
  try {
    // Fetch template index
    const indexResponse = await fetch('/device-templates/index.json');
    if (!indexResponse.ok) {
      console.warn('No seed templates found at /device-templates/index.json');
      return { loaded: 0, skipped: 0 };
    }

    const index: TemplateIndex = await indexResponse.json();

    let loaded = 0;
    let skipped = 0;

    // Filter templates if specific IDs requested
    const templatesToLoad = templateIds
      ? index.templates.filter(t => templateIds.includes(t.id))
      : index.templates;

    for (const templateEntry of templatesToLoad) {
      // Check if device already exists
      const existing = await db.devices
        .where('name')
        .equals(templateEntry.name)
        .first();

      if (existing) {
        skipped++;
        continue;
      }

      // Load template file
      try {
        const templateResponse = await fetch(`/device-templates/${templateEntry.file}`);
        if (!templateResponse.ok) {
          console.warn(`Failed to load template: ${templateEntry.file}`);
          skipped++;
          continue;
        }

        const template: DeviceTemplate = await templateResponse.json();
        await importDeviceTemplate(template);
        loaded++;
      } catch (err) {
        console.warn(`Error loading template ${templateEntry.file}:`, err);
        skipped++;
      }
    }

    return { loaded, skipped };
  } catch (err) {
    console.warn('Error loading seed templates:', err);
    return { loaded: 0, skipped: 0 };
  }
}

// ============================================================================
// Backup/Recovery (localStorage fallback)
// ============================================================================

const BACKUP_KEY = 'swayai-device-library-backup';

export async function createBackup(): Promise<void> {
  try {
    const backup = await exportLibrary();
    localStorage.setItem(BACKUP_KEY, JSON.stringify(backup));
  } catch (err) {
    console.warn('Failed to create device library backup:', err);
  }
}

export async function restoreFromBackup(): Promise<boolean> {
  try {
    const backupStr = localStorage.getItem(BACKUP_KEY);
    if (!backupStr) return false;

    const backup: LibraryExport = JSON.parse(backupStr);
    await importLibrary(backup, false);
    return true;
  } catch (err) {
    console.warn('Failed to restore device library from backup:', err);
    return false;
  }
}

export function clearBackup(): void {
  localStorage.removeItem(BACKUP_KEY);
}

// ============================================================================
// Initialization
// ============================================================================

export async function initializeLibrary(
  autoLoadTemplates: boolean = true
): Promise<{ initialized: boolean; deviceCount: number }> {
  try {
    const deviceCount = await db.devices.count();

    // Create backup of existing data
    if (deviceCount > 0) {
      await createBackup();
    }

    // If empty, try to restore or load templates
    if (deviceCount === 0) {
      // Try localStorage backup first
      const restored = await restoreFromBackup();
      if (restored) {
        const newCount = await db.devices.count();
        return { initialized: true, deviceCount: newCount };
      }

      // Fall back to seed templates
      if (autoLoadTemplates) {
        const { loaded } = await loadSeedTemplates();
        return { initialized: true, deviceCount: loaded };
      }
    }

    return { initialized: true, deviceCount };
  } catch (err) {
    console.error('Failed to initialize device library:', err);
    return { initialized: false, deviceCount: 0 };
  }
}

// ============================================================================
// Debug Helpers (exposed on window for console debugging)
// ============================================================================

if (typeof window !== 'undefined') {
  (window as any).deviceLibraryDB = db;
  (window as any).checkDevices = async () => {
    const devices = await getAllDevices();
    console.table(devices);
    return devices;
  };
  (window as any).resetDeviceLibrary = async () => {
    await db.devices.clear();
    await db.parameters.clear();
    clearBackup();
    console.log('Device library cleared');
  };
}
