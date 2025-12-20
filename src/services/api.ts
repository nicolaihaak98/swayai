/**
 * API Service
 *
 * Client-side API functions for interacting with the backend.
 * In this initial version, we use local storage / IndexedDB.
 * These can be swapped to actual HTTP calls when a backend is added.
 */

import type { Device, DeviceControl, MappingConfig, Mapping } from '../domain/types';

// ============================================================================
// Configuration
// ============================================================================

const API_BASE = import.meta.env.VITE_API_BASE || '/api';

// ============================================================================
// Device API
// ============================================================================

export const deviceApi = {
  /**
   * Get all devices
   */
  async getAll(): Promise<Device[]> {
    const response = await fetch(`${API_BASE}/devices`);
    if (!response.ok) throw new Error('Failed to fetch devices');
    return response.json();
  },

  /**
   * Get a single device by ID
   */
  async getById(id: string): Promise<Device | null> {
    const response = await fetch(`${API_BASE}/devices/${id}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Failed to fetch device');
    return response.json();
  },

  /**
   * Create a new device
   */
  async create(device: Omit<Device, 'id' | 'createdAt' | 'updatedAt'>): Promise<Device> {
    const response = await fetch(`${API_BASE}/devices`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(device),
    });
    if (!response.ok) throw new Error('Failed to create device');
    return response.json();
  },

  /**
   * Update an existing device
   */
  async update(id: string, updates: Partial<Device>): Promise<Device> {
    const response = await fetch(`${API_BASE}/devices/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update device');
    return response.json();
  },

  /**
   * Delete a device
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/devices/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete device');
  },

  /**
   * Get controls for a device
   */
  async getControls(deviceId: string): Promise<DeviceControl[]> {
    const response = await fetch(`${API_BASE}/devices/${deviceId}/controls`);
    if (!response.ok) throw new Error('Failed to fetch controls');
    return response.json();
  },
};

// ============================================================================
// Mapping Config API
// ============================================================================

export const mappingApi = {
  /**
   * Get all mapping configurations
   */
  async getAll(): Promise<MappingConfig[]> {
    const response = await fetch(`${API_BASE}/mappings`);
    if (!response.ok) throw new Error('Failed to fetch mappings');
    return response.json();
  },

  /**
   * Get a single mapping config by ID
   */
  async getById(id: string): Promise<MappingConfig | null> {
    const response = await fetch(`${API_BASE}/mappings/${id}`);
    if (response.status === 404) return null;
    if (!response.ok) throw new Error('Failed to fetch mapping');
    return response.json();
  },

  /**
   * Create a new mapping configuration
   */
  async create(config: Omit<MappingConfig, 'id' | 'createdAt' | 'updatedAt'>): Promise<MappingConfig> {
    const response = await fetch(`${API_BASE}/mappings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(config),
    });
    if (!response.ok) throw new Error('Failed to create mapping');
    return response.json();
  },

  /**
   * Update an existing mapping configuration
   */
  async update(id: string, updates: Partial<MappingConfig>): Promise<MappingConfig> {
    const response = await fetch(`${API_BASE}/mappings/${id}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(updates),
    });
    if (!response.ok) throw new Error('Failed to update mapping');
    return response.json();
  },

  /**
   * Delete a mapping configuration
   */
  async delete(id: string): Promise<void> {
    const response = await fetch(`${API_BASE}/mappings/${id}`, {
      method: 'DELETE',
    });
    if (!response.ok) throw new Error('Failed to delete mapping');
  },
};

// ============================================================================
// Sway-specific API
// ============================================================================

export const swayApi = {
  /**
   * Import a .midiremote file
   */
  async importMidiremote(file: File): Promise<Device> {
    const formData = new FormData();
    formData.append('file', file);

    const response = await fetch(`${API_BASE}/sway/import-midiremote`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to import .midiremote file');
    return response.json();
  },

  /**
   * Export a device to .midiremote format
   */
  async exportMidiremote(deviceId: string): Promise<Blob> {
    const response = await fetch(`${API_BASE}/sway/export-midiremote/${deviceId}`, {
      method: 'POST',
    });
    if (!response.ok) throw new Error('Failed to export .midiremote file');
    return response.blob();
  },
};

// ============================================================================
// Ingestion API (for AI-powered extraction)
// ============================================================================

export const ingestionApi = {
  /**
   * Extract device definition from uploaded manual/documentation
   */
  async extractFromDocument(file: File, deviceName?: string): Promise<Device> {
    const formData = new FormData();
    formData.append('file', file);
    if (deviceName) formData.append('deviceName', deviceName);

    const response = await fetch(`${API_BASE}/ingestion/extract`, {
      method: 'POST',
      body: formData,
    });
    if (!response.ok) throw new Error('Failed to extract device from document');
    return response.json();
  },

  /**
   * Extract device definition from URL
   */
  async extractFromUrl(url: string, deviceName?: string): Promise<Device> {
    const response = await fetch(`${API_BASE}/ingestion/extract-url`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url, deviceName }),
    });
    if (!response.ok) throw new Error('Failed to extract device from URL');
    return response.json();
  },
};

// ============================================================================
// Local Storage Fallback (for frontend-only mode)
// ============================================================================

const STORAGE_KEYS = {
  devices: 'swayai_devices',
  mappings: 'swayai_mappings',
};

export const localStorageApi = {
  devices: {
    getAll(): Device[] {
      const data = localStorage.getItem(STORAGE_KEYS.devices);
      return data ? JSON.parse(data) : [];
    },

    save(devices: Device[]): void {
      localStorage.setItem(STORAGE_KEYS.devices, JSON.stringify(devices));
    },

    add(device: Device): void {
      const devices = this.getAll();
      devices.push(device);
      this.save(devices);
    },

    update(id: string, updates: Partial<Device>): void {
      const devices = this.getAll();
      const index = devices.findIndex((d) => d.id === id);
      if (index !== -1) {
        devices[index] = { ...devices[index], ...updates };
        this.save(devices);
      }
    },

    remove(id: string): void {
      const devices = this.getAll().filter((d) => d.id !== id);
      this.save(devices);
    },
  },

  mappings: {
    getAll(): MappingConfig[] {
      const data = localStorage.getItem(STORAGE_KEYS.mappings);
      return data ? JSON.parse(data) : [];
    },

    save(mappings: MappingConfig[]): void {
      localStorage.setItem(STORAGE_KEYS.mappings, JSON.stringify(mappings));
    },

    add(mapping: MappingConfig): void {
      const mappings = this.getAll();
      mappings.push(mapping);
      this.save(mappings);
    },

    update(id: string, updates: Partial<MappingConfig>): void {
      const mappings = this.getAll();
      const index = mappings.findIndex((m) => m.id === id);
      if (index !== -1) {
        mappings[index] = { ...mappings[index], ...updates };
        this.save(mappings);
      }
    },

    remove(id: string): void {
      const mappings = this.getAll().filter((m) => m.id !== id);
      this.save(mappings);
    },
  },
};
