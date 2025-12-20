/**
 * SwayAI Domain Types
 *
 * Device-agnostic domain model for MIDI controllers, synths, and effects.
 * This is the single source of truth for all device configurations.
 */

// ============================================================================
// Core Device Types
// ============================================================================

export type DeviceKind = 'controller' | 'synth' | 'fx' | 'drum_machine' | 'sampler' | 'other';

export type DeviceControlType =
  | 'pad'
  | 'button'
  | 'knob'
  | 'fader'
  | 'encoder'
  | 'axis'        // Motion sensor axis (Sway-specific)
  | 'trigger'
  | 'led'
  | 'display'
  | 'other';

export type MidiMessageKind =
  | 'note'
  | 'cc'
  | 'cc_relative'   // Relative/endless encoder
  | 'pitchbend'
  | 'program'
  | 'aftertouch'
  | 'poly_aftertouch'
  | 'nrpn'
  | 'rpn'
  | 'sysex';

export type RelativeMode =
  | 'offset_binary'   // 64=0, 65=+1, 63=-1
  | 'sign_magnitude'  // 0=+0, 1=+1, 65=-1
  | 'twos_complement'; // 127=-1, 1=+1

// ============================================================================
// MIDI Message Specification
// ============================================================================

export interface MidiMessageSpec {
  kind: MidiMessageKind;
  channel: number;        // 1-16 (human-friendly)
  number?: number;        // CC number, note number, program number, etc. (0-127)
  numberHigh?: number;    // NRPN/RPN MSB, or 14-bit CC MSB
  min?: number;           // Minimum value (default: 0)
  max?: number;           // Maximum value (default: 127)

  // For relative/endless encoders
  relativeMode?: RelativeMode;

  // For bipolar controls (like pitch bend or motion axes)
  centerValue?: number;   // Center/neutral position

  // SysEx template (for devices with SysEx control)
  sysexTemplate?: number[];  // Byte array with placeholders
  sysexValueIndex?: number;  // Index where value should be inserted
}

// ============================================================================
// Device Control
// ============================================================================

export interface ControlLayout {
  x: number;
  y: number;
  width: number;
  height: number;
  group?: string;         // Visual grouping (e.g., "pads", "knobs", "motion")
  rotation?: number;      // For rotated controls (degrees)
  shape?: 'circle' | 'rect' | 'rounded' | 'custom';
}

export interface DeviceControl {
  id: string;
  name: string;           // Human-readable (e.g., "Top Left Knob", "Tilt X")
  role?: string;          // Semantic role (e.g., "sway_tilt_x", "filter_cutoff")
  type: DeviceControlType;
  layout?: ControlLayout;

  // What MIDI messages this control sends (output) or receives (input)
  midiOutput?: MidiMessageSpec[];   // Messages the control sends
  midiInput?: MidiMessageSpec[];    // Messages the control receives (for motorized/LED feedback)

  // Hardware-specific metadata
  label?: string;         // Physical label on device
  color?: string;         // LED color if applicable

  // Control behavior
  bipolar?: boolean;      // True for pitch bend, tilt, etc.
  momentary?: boolean;    // True for buttons that don't latch

  // Sway-specific: motion sensor configuration
  motionConfig?: {
    axis: 'x' | 'y' | 'z' | 'roll' | 'pitch' | 'yaw';
    sensitivity?: number;
    deadzone?: number;
    invert?: boolean;
  };
}

// ============================================================================
// Device Definition
// ============================================================================

export interface Device {
  id: string;
  name: string;
  manufacturer?: string;
  description?: string;
  tags?: string[];
  defaultMidiChannel?: number;  // 1-16
  deviceKind: DeviceKind;

  // All controls on this device
  controls: DeviceControl[];

  // Device identification for auto-detection
  usbVendorId?: number;
  usbProductId?: number;
  midiPortNamePattern?: string;  // Regex pattern to match port names

  // Device-specific metadata
  metadata?: {
    firmwareVersion?: string;
    supportsSysEx?: boolean;
    sysexDeviceId?: number[];
    imageUrl?: string;
    manualUrl?: string;
    websiteUrl?: string;
    [key: string]: unknown;
  };

  // Timestamps
  createdAt?: Date;
  updatedAt?: Date;

  // Origin tracking (manual, imported, AI-generated)
  source?: 'manual' | 'import_midiremote' | 'import_ableton' | 'ai_generated';
}

// ============================================================================
// Mapping Configuration
// ============================================================================

export type TransformCurve = 'linear' | 'log' | 'exp' | 'scurve';

export interface MappingTransform {
  scale?: number;         // Multiply value by this
  offset?: number;        // Add this after scaling
  invert?: boolean;       // Invert the value range
  curve?: TransformCurve; // Response curve

  // Range remapping
  inputMin?: number;
  inputMax?: number;
  outputMin?: number;
  outputMax?: number;
}

export interface Mapping {
  id: string;

  // Source (controller) side
  sourceDeviceId: string;
  sourceControlId: string;

  // Target (synth/fx) side - optional for "learn" scenarios
  targetDeviceId?: string;
  targetControlId?: string;

  // Direct MIDI override (when not mapping to a known device control)
  targetMidi?: MidiMessageSpec;

  // Value transformation
  transform?: MappingTransform;

  // Mapping behavior
  enabled?: boolean;
  bidirectional?: boolean;  // For motorized faders, LED feedback

  // User notes
  notes?: string;
}

export interface MappingConfig {
  id: string;
  name: string;
  description?: string;

  // Source controller (e.g., Sway)
  sourceDeviceId: string;

  // Target devices this config maps to
  targetDeviceIds: string[];

  // Individual control mappings
  mappings: Mapping[];

  // Timestamps
  createdAt?: Date;
  updatedAt?: Date;
}

// ============================================================================
// MIDI Runtime Types (for Web MIDI integration)
// ============================================================================

export interface MidiPort {
  id: string;
  name: string;
  manufacturer: string;
  state: 'connected' | 'disconnected';
  type: 'input' | 'output';
}

export interface MidiMessage {
  type: MidiMessageKind | 'unknown';
  channel: number;        // 1-16
  rawChannel: number;     // 0-15 (as received)

  // Message-specific data
  note?: number;
  velocity?: number;
  controller?: number;
  value?: number;
  program?: number;
  pressure?: number;
  pitchBend?: number;     // -8192 to 8191

  // Raw bytes for debugging/SysEx
  rawBytes: Uint8Array;
  timestamp: number;
}

// ============================================================================
// Cubase .midiremote Types
// ============================================================================

export interface MidiRemoteObject {
  id: number;
  type: string;
  members: Record<string, unknown>;
}

export interface MidiRemoteDocument {
  api: string;
  version: string;
  objects: {
    root: number;
    internal: MidiRemoteObject[];
  };
}

// ============================================================================
// AI Integration Types
// ============================================================================

export interface DeviceIngestionInput {
  text: string;
  fileName?: string;
  deviceName?: string;
  manufacturer?: string;
}

export interface DeviceIngestionResult {
  device: Device;
  confidence: number;
  warnings?: string[];
  rawExtraction?: unknown;
}
