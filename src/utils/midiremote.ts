/**
 * Cubase .midiremote File Utilities
 *
 * Handles import and export of Steinberg MIDI Remote files.
 * Format: "Steinberg Resource File\r\n" header + zlib-compressed JSON
 */

import pako from 'pako';
import type {
  Device,
  DeviceControl,
  MidiMessageSpec,
  MidiRemoteDocument,
  MidiRemoteObject,
  ControlLayout,
} from '../domain/types';

// ============================================================================
// Constants
// ============================================================================

const STEINBERG_HEADER = 'Steinberg Resource File\r\n';
const HEADER_BYTES = new TextEncoder().encode(STEINBERG_HEADER);

// ============================================================================
// Object Index Builder
// ============================================================================

interface ObjectIndex {
  [id: number]: MidiRemoteObject;
}

function buildObjectIndex(doc: MidiRemoteDocument): ObjectIndex {
  const index: ObjectIndex = {};
  for (const obj of doc.objects.internal) {
    index[obj.id] = obj;
  }
  return index;
}

function resolveRef(index: ObjectIndex, id: number | undefined): MidiRemoteObject | null {
  if (id === undefined || id === null) return null;
  return index[id] || null;
}

// ============================================================================
// Import: Parse .midiremote file
// ============================================================================

export interface MidiRemoteImportResult {
  document: MidiRemoteDocument;
  device: Device;
  warnings: string[];
}

/**
 * Import a .midiremote file and extract device definition
 */
export async function importMidiRemote(
  fileBuffer: ArrayBuffer
): Promise<MidiRemoteImportResult> {
  const warnings: string[] = [];
  const bytes = new Uint8Array(fileBuffer);

  // Verify header
  const headerSlice = bytes.slice(0, HEADER_BYTES.length);
  const headerStr = new TextDecoder().decode(headerSlice);

  if (headerStr !== STEINBERG_HEADER) {
    throw new Error('Invalid .midiremote file: missing Steinberg header');
  }

  // Decompress remaining bytes
  const compressedData = bytes.slice(HEADER_BYTES.length);
  let jsonStr: string;

  try {
    const decompressed = pako.inflate(compressedData);
    jsonStr = new TextDecoder().decode(decompressed);
  } catch (err) {
    throw new Error('Failed to decompress .midiremote file: ' + (err instanceof Error ? err.message : 'unknown error'));
  }

  // Parse JSON
  let doc: MidiRemoteDocument;
  try {
    doc = JSON.parse(jsonStr);
  } catch (err) {
    throw new Error('Failed to parse .midiremote JSON: ' + (err instanceof Error ? err.message : 'unknown error'));
  }

  // Build object index
  const index = buildObjectIndex(doc);

  // Extract device information
  const device = extractDeviceFromDocument(doc, index, warnings);

  return {
    document: doc,
    device,
    warnings,
  };
}

/**
 * Extract Device definition from parsed .midiremote document
 */
function extractDeviceFromDocument(
  doc: MidiRemoteDocument,
  index: ObjectIndex,
  warnings: string[]
): Device {
  // Find DeviceDriver object
  const driverObj = doc.objects.internal.find((obj) => obj.type === 'DeviceDriver');
  if (!driverObj) {
    throw new Error('No DeviceDriver object found in .midiremote file');
  }

  const members = driverObj.members as Record<string, unknown>;

  // Extract basic info
  const name = (members.DeviceName as string) || 'Unknown Device';
  const manufacturer = (members.VendorName as string) || undefined;

  // Find Surface to get controls
  const surfaceId = members.Surface as number | undefined;
  const surfaceObj = resolveRef(index, surfaceId);

  const controls: DeviceControl[] = [];

  if (surfaceObj) {
    const surfaceMembers = surfaceObj.members as Record<string, unknown>;
    const elementIds = surfaceMembers.SurfaceElements as number[] | undefined;

    if (elementIds && Array.isArray(elementIds)) {
      for (const elementId of elementIds) {
        const control = extractControlFromElement(index, elementId, warnings);
        if (control) {
          controls.push(control);
        }
      }
    }
  }

  // Determine port name pattern from detection
  const midiPortNamePattern = extractPortNamePattern(doc, index);

  return {
    id: `midiremote_${Date.now()}`,
    name,
    manufacturer,
    deviceKind: 'controller',
    controls,
    midiPortNamePattern,
    source: 'import_midiremote',
    metadata: {
      midiremoteVersion: doc.version,
      originalObjectCount: doc.objects.internal.length,
    },
  };
}

/**
 * Extract a single control from a SurfaceElement
 */
function extractControlFromElement(
  index: ObjectIndex,
  elementId: number,
  warnings: string[]
): DeviceControl | null {
  const element = resolveRef(index, elementId);
  if (!element) return null;

  const members = element.members as Record<string, unknown>;
  const elementType = element.type;

  // Map element types to our control types
  const typeMap: Record<string, DeviceControl['type']> = {
    TriggerPad: 'pad',
    Knob: 'knob',
    Fader: 'fader',
    Button: 'button',
    PushEncoder: 'encoder',
    JoyStickXY: 'axis',
    TouchStrip: 'fader',
  };

  const controlType = typeMap[elementType] || 'other';

  // Extract layout
  const rect = members.Rect as { X?: number; Y?: number; W?: number; H?: number } | undefined;
  const layout: ControlLayout | undefined = rect
    ? {
        x: rect.X || 0,
        y: rect.Y || 0,
        width: rect.W || 50,
        height: rect.H || 50,
      }
    : undefined;

  // Extract MIDI binding
  const surfaceValueId = members.SurfaceValue as number | undefined;
  const midiOutput = extractMidiBinding(index, surfaceValueId, warnings);

  // Generate control ID and name
  const controlId = `ctrl_${elementId}`;
  const controlName = (members.Name as string) || `${elementType}_${elementId}`;

  return {
    id: controlId,
    name: controlName,
    type: controlType,
    layout,
    midiOutput: midiOutput ? [midiOutput] : undefined,
  };
}

/**
 * Extract MIDI binding from SurfaceElementValue chain
 */
function extractMidiBinding(
  index: ObjectIndex,
  surfaceValueId: number | undefined,
  warnings: string[]
): MidiMessageSpec | null {
  const surfaceValue = resolveRef(index, surfaceValueId);
  if (!surfaceValue) return null;

  const valueMembers = surfaceValue.members as Record<string, unknown>;
  const midiBindingId = valueMembers.MidiBinding as number | undefined;

  const midiBinding = resolveRef(index, midiBindingId);
  if (!midiBinding) return null;

  const bindingMembers = midiBinding.members as Record<string, unknown>;
  const channelBindingId = bindingMembers.MidiChannelBinding as number | undefined;

  const channelBinding = resolveRef(index, channelBindingId);
  if (!channelBinding) return null;

  const channelMembers = channelBinding.members as Record<string, unknown>;
  const bindingType = channelBinding.type;

  // Extract channel (0-based in file, convert to 1-based)
  const channelNumber = (channelMembers.ChannelNumber as number) ?? 0;
  const channel = channelNumber + 1;

  // Extract value range
  const rangeId = channelMembers.ValueRange as number | undefined;
  const rangeObj = resolveRef(index, rangeId);
  let min = 0;
  let max = 127;

  if (rangeObj) {
    const rangeMembers = rangeObj.members as Record<string, unknown>;
    min = (rangeMembers.Min as number) ?? 0;
    max = (rangeMembers.Max as number) ?? 127;
  }

  // Determine message type and number
  if (bindingType === 'MidiBindingToControlChange') {
    const ccNumber = (channelMembers.ControlChangeNumber as number) ?? 0;
    return {
      kind: 'cc',
      channel,
      number: ccNumber,
      min,
      max,
    };
  }

  if (bindingType === 'MidiBindingToNote') {
    const pitch = (channelMembers.Pitch as number) ?? 0;
    return {
      kind: 'note',
      channel,
      number: pitch,
      min,
      max,
    };
  }

  if (bindingType === 'MidiBindingToPitchBend') {
    return {
      kind: 'pitchbend',
      channel,
      min: -8192,
      max: 8191,
      centerValue: 0,
    };
  }

  warnings.push(`Unknown MIDI binding type: ${bindingType}`);
  return null;
}

/**
 * Extract port name pattern from device detection configuration
 */
function extractPortNamePattern(
  doc: MidiRemoteDocument,
  index: ObjectIndex
): string | undefined {
  // Find DetectionInputNameFilterEquals objects
  for (const obj of doc.objects.internal) {
    if (obj.type === 'DetectionInputNameFilterEquals' || obj.type === 'DetectionOutputNameFilterEquals') {
      const members = obj.members as Record<string, unknown>;
      const filterValue = members.FilterValue as string | undefined;
      if (filterValue) {
        // Return as regex pattern
        return filterValue.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      }
    }
  }

  return undefined;
}

// ============================================================================
// Export: Generate .midiremote file
// ============================================================================

export interface MidiRemoteExportOptions {
  /** Template document to base export on (preserves structure) */
  template?: MidiRemoteDocument;
  /** Device definition to export */
  device: Device;
  /** Vendor name override */
  vendorName?: string;
  /** Device name override */
  deviceName?: string;
}

/**
 * Export a Device definition to .midiremote format
 */
export function exportMidiRemote(options: MidiRemoteExportOptions): ArrayBuffer {
  const { device, template, vendorName, deviceName } = options;

  let doc: MidiRemoteDocument;

  if (template) {
    // Clone template and update MIDI bindings
    doc = JSON.parse(JSON.stringify(template));
    updateMidiBindingsInDocument(doc, device);
  } else {
    // Generate new document from scratch
    doc = generateMidiRemoteDocument(device, vendorName, deviceName);
  }

  // Serialize to JSON
  const jsonStr = JSON.stringify(doc, null, 2);
  const jsonBytes = new TextEncoder().encode(jsonStr);

  // Compress with zlib
  const compressed = pako.deflate(jsonBytes);

  // Combine header + compressed data
  const result = new Uint8Array(HEADER_BYTES.length + compressed.length);
  result.set(HEADER_BYTES, 0);
  result.set(compressed, HEADER_BYTES.length);

  return result.buffer;
}

/**
 * Update MIDI bindings in an existing document based on device definition
 */
function updateMidiBindingsInDocument(doc: MidiRemoteDocument, device: Device): void {
  const index = buildObjectIndex(doc);

  // Create a map of control ID to MIDI spec for quick lookup
  const controlMidiMap = new Map<string, MidiMessageSpec>();
  for (const control of device.controls) {
    if (control.midiOutput && control.midiOutput.length > 0) {
      controlMidiMap.set(control.id, control.midiOutput[0]);
    }
  }

  // Walk through document and update bindings
  for (const obj of doc.objects.internal) {
    if (obj.type === 'MidiBindingToControlChange') {
      const members = obj.members as Record<string, unknown>;
      // Find corresponding control by matching up the chain
      // This is a simplified approach - in practice you'd trace the full chain
      const midiSpec = findMidiSpecForBinding(index, obj.id, device);
      if (midiSpec && midiSpec.kind === 'cc') {
        members.ControlChangeNumber = midiSpec.number;
        members.ChannelNumber = (midiSpec.channel || 1) - 1;
      }
    } else if (obj.type === 'MidiBindingToNote') {
      const members = obj.members as Record<string, unknown>;
      const midiSpec = findMidiSpecForBinding(index, obj.id, device);
      if (midiSpec && midiSpec.kind === 'note') {
        members.Pitch = midiSpec.number;
        members.ChannelNumber = (midiSpec.channel || 1) - 1;
      }
    }
  }
}

/**
 * Find the MidiMessageSpec for a binding object by tracing back to the control
 */
function findMidiSpecForBinding(
  index: ObjectIndex,
  bindingId: number,
  device: Device
): MidiMessageSpec | null {
  // Simplified: In a full implementation, you'd trace:
  // MidiBindingTo* -> SurfaceValueMidiBinding -> SurfaceElementValue -> SurfaceElement
  // Then match SurfaceElement to our Device control

  // For now, return null - the template-based approach preserves original bindings
  return null;
}

/**
 * Generate a new MidiRemoteDocument from a Device definition
 */
function generateMidiRemoteDocument(
  device: Device,
  vendorName?: string,
  deviceName?: string
): MidiRemoteDocument {
  // This is a simplified generator - a full implementation would create
  // the complete object graph including Surface, SurfaceElements, etc.

  let nextId = 1;
  const objects: MidiRemoteObject[] = [];

  // DeviceDriver
  const driverId = nextId++;
  objects.push({
    id: driverId,
    type: 'DeviceDriver',
    members: {
      VendorName: vendorName || device.manufacturer || 'Unknown',
      DeviceName: deviceName || device.name,
      CreatedBy: 'SwayAI',
      // References to other objects would go here
    },
  });

  // For each control, create SurfaceElement and MIDI bindings
  for (const control of device.controls) {
    const elementId = nextId++;
    const surfaceValueId = nextId++;
    const midiBindingId = nextId++;
    const channelBindingId = nextId++;
    const valueRangeId = nextId++;

    // Map control type to Cubase element type
    const elementTypeMap: Record<string, string> = {
      pad: 'TriggerPad',
      button: 'Button',
      knob: 'Knob',
      fader: 'Fader',
      encoder: 'PushEncoder',
      axis: 'JoyStickXY',
    };
    const elementType = elementTypeMap[control.type] || 'Knob';

    // SurfaceElement
    objects.push({
      id: elementId,
      type: elementType,
      members: {
        Name: control.name,
        Rect: control.layout
          ? {
              X: control.layout.x,
              Y: control.layout.y,
              W: control.layout.width,
              H: control.layout.height,
            }
          : { X: 0, Y: 0, W: 50, H: 50 },
        SurfaceValue: surfaceValueId,
      },
    });

    // Get MIDI spec
    const midiSpec = control.midiOutput?.[0];
    if (midiSpec) {
      // Value range
      objects.push({
        id: valueRangeId,
        type: 'MidiBindingValueRange7Bit',
        members: {
          Min: midiSpec.min ?? 0,
          Max: midiSpec.max ?? 127,
        },
      });

      // Channel binding
      const bindingType =
        midiSpec.kind === 'note'
          ? 'MidiBindingToNote'
          : midiSpec.kind === 'pitchbend'
          ? 'MidiBindingToPitchBend'
          : 'MidiBindingToControlChange';

      objects.push({
        id: channelBindingId,
        type: bindingType,
        members: {
          ChannelNumber: (midiSpec.channel || 1) - 1,
          ...(midiSpec.kind === 'cc' && { ControlChangeNumber: midiSpec.number }),
          ...(midiSpec.kind === 'note' && { Pitch: midiSpec.number }),
          Type: 'Absolute',
          ValueRange: valueRangeId,
        },
      });

      // MIDI binding wrapper
      objects.push({
        id: midiBindingId,
        type: 'SurfaceValueMidiBinding',
        members: {
          MidiChannelBinding: channelBindingId,
        },
      });

      // Surface value
      objects.push({
        id: surfaceValueId,
        type: 'SurfaceElementValue',
        members: {
          MidiBinding: midiBindingId,
        },
      });
    }
  }

  return {
    api: 'midiremote',
    version: '1.0',
    objects: {
      root: driverId,
      internal: objects,
    },
  };
}

// ============================================================================
// Utility: Read file as ArrayBuffer
// ============================================================================

export function readFileAsArrayBuffer(file: File): Promise<ArrayBuffer> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

// ============================================================================
// Utility: Download ArrayBuffer as file
// ============================================================================

export function downloadArrayBuffer(
  buffer: ArrayBuffer,
  filename: string,
  mimeType: string = 'application/octet-stream'
): void {
  const blob = new Blob([buffer], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
