/**
 * Device Store (Zustand)
 *
 * Central state management for devices, controls, and mappings.
 * Uses Zustand for simple, hook-based state management.
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type { Device, DeviceControl, MappingConfig, Mapping, MidiMessage } from '../domain/types';

// ============================================================================
// Store State Types
// ============================================================================

interface DeviceState {
  // Device library
  devices: Device[];
  selectedDeviceId: string | null;

  // Mapping configurations
  mappingConfigs: MappingConfig[];
  activeMappingConfigId: string | null;

  // UI state
  selectedControlId: string | null;
  isEditing: boolean;

  // Live MIDI state (for real-time feedback)
  liveControlValues: Record<string, number>; // controlId -> value (0-127)
  lastMidiMessage: MidiMessage | null;

  // MIDI Learn state
  midiLearnTarget: string | null; // controlId being learned

  // Actions
  setDevices: (devices: Device[]) => void;
  addDevice: (device: Device) => void;
  updateDevice: (id: string, updates: Partial<Device>) => void;
  removeDevice: (id: string) => void;
  selectDevice: (id: string | null) => void;

  setMappingConfigs: (configs: MappingConfig[]) => void;
  addMappingConfig: (config: MappingConfig) => void;
  updateMappingConfig: (id: string, updates: Partial<MappingConfig>) => void;
  removeMappingConfig: (id: string) => void;
  setActiveMappingConfig: (id: string | null) => void;

  selectControl: (id: string | null) => void;
  setEditing: (editing: boolean) => void;

  updateLiveControlValue: (controlId: string, value: number) => void;
  setLastMidiMessage: (message: MidiMessage | null) => void;

  setMidiLearnTarget: (controlId: string | null) => void;
  applyMidiLearn: (controlId: string, message: MidiMessage) => void;
}

// ============================================================================
// Store Implementation
// ============================================================================

export const useDeviceStore = create<DeviceState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        devices: [],
        selectedDeviceId: null,
        mappingConfigs: [],
        activeMappingConfigId: null,
        selectedControlId: null,
        isEditing: false,
        liveControlValues: {},
        lastMidiMessage: null,
        midiLearnTarget: null,

        // Device actions
        setDevices: (devices) => set({ devices }),

        addDevice: (device) =>
          set((state) => ({
            devices: [...state.devices, device],
          })),

        updateDevice: (id, updates) =>
          set((state) => ({
            devices: state.devices.map((d) =>
              d.id === id ? { ...d, ...updates, updatedAt: new Date() } : d
            ),
          })),

        removeDevice: (id) =>
          set((state) => ({
            devices: state.devices.filter((d) => d.id !== id),
            selectedDeviceId:
              state.selectedDeviceId === id ? null : state.selectedDeviceId,
          })),

        selectDevice: (id) => set({ selectedDeviceId: id, selectedControlId: null }),

        // Mapping config actions
        setMappingConfigs: (configs) => set({ mappingConfigs: configs }),

        addMappingConfig: (config) =>
          set((state) => ({
            mappingConfigs: [...state.mappingConfigs, config],
          })),

        updateMappingConfig: (id, updates) =>
          set((state) => ({
            mappingConfigs: state.mappingConfigs.map((c) =>
              c.id === id ? { ...c, ...updates, updatedAt: new Date() } : c
            ),
          })),

        removeMappingConfig: (id) =>
          set((state) => ({
            mappingConfigs: state.mappingConfigs.filter((c) => c.id !== id),
            activeMappingConfigId:
              state.activeMappingConfigId === id ? null : state.activeMappingConfigId,
          })),

        setActiveMappingConfig: (id) => set({ activeMappingConfigId: id }),

        // UI state actions
        selectControl: (id) => set({ selectedControlId: id }),
        setEditing: (editing) => set({ isEditing: editing }),

        // Live MIDI state
        updateLiveControlValue: (controlId, value) =>
          set((state) => ({
            liveControlValues: {
              ...state.liveControlValues,
              [controlId]: value,
            },
          })),

        setLastMidiMessage: (message) => set({ lastMidiMessage: message }),

        // MIDI Learn
        setMidiLearnTarget: (controlId) => set({ midiLearnTarget: controlId }),

        applyMidiLearn: (controlId, message) => {
          const state = get();
          const device = state.devices.find((d) => d.id === state.selectedDeviceId);
          if (!device) return;

          const controlIndex = device.controls.findIndex((c) => c.id === controlId);
          if (controlIndex === -1) return;

          // Create MIDI spec from learned message
          const midiSpec = {
            kind: message.type as 'note' | 'cc',
            channel: message.channel,
            number:
              message.type === 'cc'
                ? message.controller
                : message.type === 'note'
                ? message.note
                : undefined,
            min: 0,
            max: 127,
          };

          // Update control's midiOutput
          const updatedControls = [...device.controls];
          updatedControls[controlIndex] = {
            ...updatedControls[controlIndex],
            midiOutput: [midiSpec],
          };

          set((state) => ({
            devices: state.devices.map((d) =>
              d.id === device.id
                ? { ...d, controls: updatedControls, updatedAt: new Date() }
                : d
            ),
            midiLearnTarget: null,
          }));
        },
      }),
      {
        name: 'swayai-device-store',
        partialize: (state) => ({
          devices: state.devices,
          mappingConfigs: state.mappingConfigs,
        }),
      }
    ),
    { name: 'DeviceStore' }
  )
);

// ============================================================================
// Selectors (derived state)
// ============================================================================

export const useSelectedDevice = () =>
  useDeviceStore((state) => {
    if (!state.selectedDeviceId) return null;
    return state.devices.find((d) => d.id === state.selectedDeviceId) || null;
  });

export const useSelectedControl = () =>
  useDeviceStore((state) => {
    if (!state.selectedDeviceId || !state.selectedControlId) return null;
    const device = state.devices.find((d) => d.id === state.selectedDeviceId);
    if (!device) return null;
    return device.controls.find((c) => c.id === state.selectedControlId) || null;
  });

export const useActiveMappingConfig = () =>
  useDeviceStore((state) => {
    if (!state.activeMappingConfigId) return null;
    return state.mappingConfigs.find((c) => c.id === state.activeMappingConfigId) || null;
  });

export const useControlsByGroup = () =>
  useDeviceStore((state) => {
    if (!state.selectedDeviceId) return {};
    const device = state.devices.find((d) => d.id === state.selectedDeviceId);
    if (!device) return {};

    const groups: Record<string, DeviceControl[]> = {};
    for (const control of device.controls) {
      const groupName = control.layout?.group || 'default';
      if (!groups[groupName]) {
        groups[groupName] = [];
      }
      groups[groupName].push(control);
    }
    return groups;
  });
