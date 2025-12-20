/**
 * Device Library Types
 *
 * Type definitions for the MIDI device library feature.
 * Allows users to store device parameter definitions and map them to Sway regions.
 */

// ============================================================================
// Device Types
// ============================================================================

export type DeviceType =
  | 'synth'
  | 'plugin'
  | 'daw'
  | 'fx'
  | 'drum_machine'
  | 'sampler'
  | 'other';

// ============================================================================
// MIDI Parameter Types
// ============================================================================

export type MidiParameterType =
  | 'CC'
  | 'NRPN'
  | 'RPN'
  | 'Note'
  | 'PitchBend'
  | 'Aftertouch'
  | 'PolyAftertouch'
  | 'ProgramChange';

// ============================================================================
// Library Device
// ============================================================================

export interface LibraryDevice {
  id?: number;                    // Auto-increment primary key
  name: string;                   // "Subsequent 37", "Serum"
  manufacturer: string;           // "Moog", "Xfer Records"
  model?: string;                 // Model number/version
  description?: string;           // User-provided description
  deviceType: DeviceType;         // synth, plugin, daw, etc.
  tags: string[];                 // ["analog", "monophonic", "bass"]
  imageUrl?: string;              // URL to device image
  manualUrl?: string;             // URL to PDF manual
  websiteUrl?: string;            // Manufacturer product page
  createdAt: number;              // Unix timestamp
  updatedAt: number;              // Unix timestamp
}

// ============================================================================
// MIDI Parameter (mappable to Sway regions)
// ============================================================================

export interface MidiParameter {
  id?: number;                    // Auto-increment primary key
  deviceId: number;               // Foreign key to LibraryDevice
  name: string;                   // "Filter Cutoff", "Resonance"
  type: MidiParameterType;        // CC, NRPN, Note, etc.
  number: number;                 // CC number (0-127) or NRPN/RPN MSB
  numberLsb?: number;             // NRPN/RPN LSB for 14-bit resolution
  channel: number;                // MIDI channel (1-16, stored as 1-based)
  min: number;                    // Minimum value (usually 0)
  max: number;                    // Maximum value (usually 127, or 16383 for 14-bit)
  defaultValue?: number;          // Default/center value
  category?: string;              // "Filter", "Oscillator", "LFO", "Envelope"
  description?: string;           // Parameter description
  // For "recommended" quick-assignment to Sway regions
  recommended?: boolean;          // Top picks for live performance
  recommendedOrder?: number;      // Position 1-16 in recommended list
  displayName?: string;           // Short name for display (max 8 chars)
}

// ============================================================================
// Parameter Categories (common groupings)
// ============================================================================

export const PARAMETER_CATEGORIES = [
  'Filter',
  'Oscillator',
  'Envelope',
  'LFO',
  'Amp',
  'Effects',
  'Modulation',
  'Mixer',
  'Global',
  'Performance',
  'Other',
] as const;

export type ParameterCategory = typeof PARAMETER_CATEGORIES[number];

// ============================================================================
// Device Template (for seed data and import/export)
// ============================================================================

export interface DeviceTemplate {
  device: Omit<LibraryDevice, 'id' | 'createdAt' | 'updatedAt'>;
  parameters: Omit<MidiParameter, 'id' | 'deviceId'>[];
}

// ============================================================================
// Template Index (catalog of available templates)
// ============================================================================

export interface TemplateIndexEntry {
  id: string;                     // "moog-subsequent-37"
  name: string;                   // "Subsequent 37"
  manufacturer: string;           // "Moog"
  description?: string;
  file: string;                   // "moog-subsequent-37.json"
  category: DeviceType;
  featured?: boolean;             // Show prominently in UI
}

export interface TemplateIndex {
  version: string;
  templates: TemplateIndexEntry[];
  categories: {
    id: DeviceType;
    name: string;
    description?: string;
  }[];
}

// ============================================================================
// Library Export Format
// ============================================================================

export interface LibraryExport {
  version: string;
  exportedAt: number;
  devices: LibraryDevice[];
  parameters: MidiParameter[];
}

// ============================================================================
// Validation Result
// ============================================================================

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

// ============================================================================
// Factory Functions
// ============================================================================

export function createDefaultDevice(
  name: string,
  manufacturer: string,
  deviceType: DeviceType = 'synth'
): Omit<LibraryDevice, 'id'> {
  const now = Date.now();
  return {
    name,
    manufacturer,
    deviceType,
    tags: [],
    createdAt: now,
    updatedAt: now,
  };
}

export function createDefaultParameter(
  deviceId: number,
  name: string,
  ccNumber: number,
  channel: number = 1
): Omit<MidiParameter, 'id'> {
  return {
    deviceId,
    name,
    type: 'CC',
    number: ccNumber,
    channel,
    min: 0,
    max: 127,
  };
}

// ============================================================================
// Validation Functions
// ============================================================================

export function validateDevice(device: Partial<LibraryDevice>): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!device.name?.trim()) {
    errors.push('Device name is required');
  }
  if (!device.manufacturer?.trim()) {
    errors.push('Manufacturer is required');
  }
  if (!device.deviceType) {
    warnings.push('Device type not specified, defaulting to "synth"');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateParameter(param: Partial<MidiParameter>): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  if (!param.name?.trim()) {
    errors.push('Parameter name is required');
  }
  if (param.deviceId === undefined) {
    errors.push('Device ID is required');
  }
  if (param.number === undefined || param.number < 0) {
    errors.push('Valid MIDI number is required');
  }
  if (param.type === 'CC' && (param.number < 0 || param.number > 127)) {
    errors.push('CC number must be between 0 and 127');
  }
  if (!param.channel || param.channel < 1 || param.channel > 16) {
    errors.push('MIDI channel must be between 1 and 16');
  }
  if (param.min !== undefined && param.max !== undefined && param.min > param.max) {
    errors.push('Min value cannot be greater than max value');
  }
  if (param.recommended && !param.recommendedOrder) {
    warnings.push('Recommended parameter should have recommendedOrder set');
  }
  if (param.displayName && param.displayName.length > 8) {
    warnings.push('Display name exceeds 8 characters and may be truncated');
  }

  return { valid: errors.length === 0, errors, warnings };
}

export function validateDeviceTemplate(template: DeviceTemplate): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Validate device
  const deviceResult = validateDevice(template.device);
  errors.push(...deviceResult.errors.map(e => `Device: ${e}`));
  warnings.push(...deviceResult.warnings.map(w => `Device: ${w}`));

  // Validate parameters
  template.parameters.forEach((param, index) => {
    const paramResult = validateParameter({ ...param, deviceId: 0 });
    errors.push(...paramResult.errors.map(e => `Parameter ${index + 1}: ${e}`));
    warnings.push(...paramResult.warnings.map(w => `Parameter ${index + 1}: ${w}`));
  });

  // Check for duplicate CC numbers on same channel
  const ccMap = new Map<string, string[]>();
  template.parameters.forEach(param => {
    if (param.type === 'CC') {
      const key = `${param.channel}-${param.number}`;
      if (!ccMap.has(key)) ccMap.set(key, []);
      ccMap.get(key)!.push(param.name);
    }
  });
  ccMap.forEach((names, key) => {
    if (names.length > 1) {
      warnings.push(`Duplicate CC ${key}: ${names.join(', ')}`);
    }
  });

  return { valid: errors.length === 0, errors, warnings };
}
