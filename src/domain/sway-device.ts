/**
 * Default Sway Device Definition
 *
 * Pre-built device definition for the Audima Labs Sway controller.
 * This serves as both a template and the default Sway configuration.
 *
 * Based on common Sway layouts - actual values should be imported
 * from .midiremote or Ableton Remote Script files for accuracy.
 */

import type { Device, DeviceControl } from './types';

// ============================================================================
// Sway Control Definitions
// ============================================================================

const swayControls: DeviceControl[] = [
  // === PADS (4x4 grid) ===
  // Row 1
  {
    id: 'pad_1',
    name: 'Pad 1',
    role: 'sway_pad_1',
    type: 'pad',
    layout: { x: 20, y: 20, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 36, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_2',
    name: 'Pad 2',
    role: 'sway_pad_2',
    type: 'pad',
    layout: { x: 90, y: 20, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 37, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_3',
    name: 'Pad 3',
    role: 'sway_pad_3',
    type: 'pad',
    layout: { x: 160, y: 20, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 38, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_4',
    name: 'Pad 4',
    role: 'sway_pad_4',
    type: 'pad',
    layout: { x: 230, y: 20, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 39, min: 0, max: 127 }],
    momentary: true,
  },

  // Row 2
  {
    id: 'pad_5',
    name: 'Pad 5',
    role: 'sway_pad_5',
    type: 'pad',
    layout: { x: 20, y: 90, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 40, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_6',
    name: 'Pad 6',
    role: 'sway_pad_6',
    type: 'pad',
    layout: { x: 90, y: 90, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 41, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_7',
    name: 'Pad 7',
    role: 'sway_pad_7',
    type: 'pad',
    layout: { x: 160, y: 90, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 42, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_8',
    name: 'Pad 8',
    role: 'sway_pad_8',
    type: 'pad',
    layout: { x: 230, y: 90, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 43, min: 0, max: 127 }],
    momentary: true,
  },

  // Row 3
  {
    id: 'pad_9',
    name: 'Pad 9',
    role: 'sway_pad_9',
    type: 'pad',
    layout: { x: 20, y: 160, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 44, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_10',
    name: 'Pad 10',
    role: 'sway_pad_10',
    type: 'pad',
    layout: { x: 90, y: 160, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 45, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_11',
    name: 'Pad 11',
    role: 'sway_pad_11',
    type: 'pad',
    layout: { x: 160, y: 160, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 46, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_12',
    name: 'Pad 12',
    role: 'sway_pad_12',
    type: 'pad',
    layout: { x: 230, y: 160, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 47, min: 0, max: 127 }],
    momentary: true,
  },

  // Row 4
  {
    id: 'pad_13',
    name: 'Pad 13',
    role: 'sway_pad_13',
    type: 'pad',
    layout: { x: 20, y: 230, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 48, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_14',
    name: 'Pad 14',
    role: 'sway_pad_14',
    type: 'pad',
    layout: { x: 90, y: 230, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 49, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_15',
    name: 'Pad 15',
    role: 'sway_pad_15',
    type: 'pad',
    layout: { x: 160, y: 230, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 50, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'pad_16',
    name: 'Pad 16',
    role: 'sway_pad_16',
    type: 'pad',
    layout: { x: 230, y: 230, width: 60, height: 60, group: 'pads', shape: 'rounded' },
    midiOutput: [{ kind: 'note', channel: 1, number: 51, min: 0, max: 127 }],
    momentary: true,
  },

  // === MOTION SENSORS ===
  {
    id: 'tilt_x',
    name: 'Tilt X',
    role: 'sway_tilt_x',
    type: 'axis',
    layout: { x: 320, y: 20, width: 80, height: 40, group: 'motion' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 1, min: 0, max: 127, centerValue: 64 }],
    bipolar: true,
    motionConfig: {
      axis: 'x',
      sensitivity: 1.0,
      deadzone: 5,
      invert: false,
    },
  },
  {
    id: 'tilt_y',
    name: 'Tilt Y',
    role: 'sway_tilt_y',
    type: 'axis',
    layout: { x: 320, y: 70, width: 80, height: 40, group: 'motion' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 2, min: 0, max: 127, centerValue: 64 }],
    bipolar: true,
    motionConfig: {
      axis: 'y',
      sensitivity: 1.0,
      deadzone: 5,
      invert: false,
    },
  },
  {
    id: 'tilt_z',
    name: 'Tilt Z',
    role: 'sway_tilt_z',
    type: 'axis',
    layout: { x: 320, y: 120, width: 80, height: 40, group: 'motion' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 3, min: 0, max: 127, centerValue: 64 }],
    bipolar: true,
    motionConfig: {
      axis: 'z',
      sensitivity: 1.0,
      deadzone: 5,
      invert: false,
    },
  },

  // === KNOBS ===
  {
    id: 'knob_1',
    name: 'Knob 1',
    role: 'sway_knob_1',
    type: 'knob',
    layout: { x: 320, y: 180, width: 50, height: 50, group: 'knobs', shape: 'circle' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 16, min: 0, max: 127 }],
  },
  {
    id: 'knob_2',
    name: 'Knob 2',
    role: 'sway_knob_2',
    type: 'knob',
    layout: { x: 380, y: 180, width: 50, height: 50, group: 'knobs', shape: 'circle' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 17, min: 0, max: 127 }],
  },
  {
    id: 'knob_3',
    name: 'Knob 3',
    role: 'sway_knob_3',
    type: 'knob',
    layout: { x: 320, y: 240, width: 50, height: 50, group: 'knobs', shape: 'circle' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 18, min: 0, max: 127 }],
  },
  {
    id: 'knob_4',
    name: 'Knob 4',
    role: 'sway_knob_4',
    type: 'knob',
    layout: { x: 380, y: 240, width: 50, height: 50, group: 'knobs', shape: 'circle' },
    midiOutput: [{ kind: 'cc', channel: 1, number: 19, min: 0, max: 127 }],
  },

  // === TRANSPORT BUTTONS ===
  {
    id: 'btn_play',
    name: 'Play',
    role: 'sway_play',
    type: 'button',
    layout: { x: 320, y: 310, width: 40, height: 30, group: 'transport' },
    midiOutput: [{ kind: 'note', channel: 1, number: 60, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'btn_stop',
    name: 'Stop',
    role: 'sway_stop',
    type: 'button',
    layout: { x: 370, y: 310, width: 40, height: 30, group: 'transport' },
    midiOutput: [{ kind: 'note', channel: 1, number: 61, min: 0, max: 127 }],
    momentary: true,
  },
  {
    id: 'btn_record',
    name: 'Record',
    role: 'sway_record',
    type: 'button',
    layout: { x: 420, y: 310, width: 40, height: 30, group: 'transport' },
    midiOutput: [{ kind: 'note', channel: 1, number: 62, min: 0, max: 127 }],
    momentary: true,
  },
];

// ============================================================================
// Default Sway Device
// ============================================================================

export const DEFAULT_SWAY_DEVICE: Device = {
  id: 'sway_default',
  name: 'The Sway',
  manufacturer: 'Audima Labs',
  description: 'Motion-sensing wireless MIDI controller with pads, knobs, and motion axes',
  deviceKind: 'controller',
  tags: ['wireless', 'motion', 'pads', 'controller'],
  defaultMidiChannel: 1,
  controls: swayControls,
  midiPortNamePattern: 'Audima Labs The Sway',
  metadata: {
    websiteUrl: 'https://audimalabs.com',
    supportsSysEx: false, // Unknown - to be discovered
    imageUrl: '/images/sway-controller.png',
  },
  source: 'manual',
};

// ============================================================================
// Factory function to create a new Sway device instance
// ============================================================================

export function createSwayDevice(overrides?: Partial<Device>): Device {
  return {
    ...DEFAULT_SWAY_DEVICE,
    id: `sway_${Date.now()}`,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  };
}

// ============================================================================
// Helper to find control by role
// ============================================================================

export function findSwayControlByRole(device: Device, role: string): DeviceControl | undefined {
  return device.controls.find((c) => c.role === role);
}

// ============================================================================
// Helper to get all controls of a type
// ============================================================================

export function getSwayControlsByType(
  device: Device,
  type: DeviceControl['type']
): DeviceControl[] {
  return device.controls.filter((c) => c.type === type);
}
