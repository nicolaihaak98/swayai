/**
 * Sway Config Transport
 *
 * Abstraction layer for exporting Sway configurations.
 * Supports .midiremote export now, with hooks for future direct SysEx programming.
 */

import type { Device, MappingConfig } from '../domain/types';
import {
  exportMidiRemote,
  downloadArrayBuffer,
  MidiRemoteExportOptions,
} from '../utils/midiremote';

// ============================================================================
// Transport Interface
// ============================================================================

export interface SwayConfigTransport {
  /**
   * Export device configuration to Cubase .midiremote format
   */
  exportToMidiremote(device: Device): Promise<void>;

  /**
   * Export mapping configuration to JSON
   */
  exportToJson(config: MappingConfig): Promise<void>;

  /**
   * Send configuration directly to Sway device via MIDI SysEx
   * (Future: requires discovering Sway's SysEx protocol)
   */
  sendToDevice(device: Device): Promise<void>;
}

// ============================================================================
// Implementation
// ============================================================================

export class SwayConfigTransportImpl implements SwayConfigTransport {
  /**
   * Export to Cubase .midiremote format
   */
  async exportToMidiremote(device: Device): Promise<void> {
    const options: MidiRemoteExportOptions = {
      device,
      vendorName: device.manufacturer || 'Audima Labs',
      deviceName: device.name,
    };

    const buffer = exportMidiRemote(options);
    const filename = `${device.name.replace(/[^a-zA-Z0-9]/g, '_')}.midiremote`;

    downloadArrayBuffer(buffer, filename, 'application/octet-stream');
  }

  /**
   * Export mapping configuration to JSON
   */
  async exportToJson(config: MappingConfig): Promise<void> {
    const json = JSON.stringify(config, null, 2);
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${config.name.replace(/[^a-zA-Z0-9]/g, '_')}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  /**
   * Send configuration directly to Sway via MIDI SysEx
   *
   * PLACEHOLDER: This requires discovering Sway's SysEx programming protocol.
   * When discovered, implement the actual SysEx message construction here.
   */
  async sendToDevice(device: Device): Promise<void> {
    // =========================================================================
    // TODO: Implement direct Sway programming when SysEx protocol is discovered
    //
    // Steps to implement:
    // 1. Discover Sway's SysEx device ID bytes
    // 2. Reverse engineer the configuration message format
    // 3. Construct SysEx messages for each control's MIDI assignment
    // 4. Send via Web MIDI output
    //
    // Example SysEx structure (hypothetical):
    // F0 00 20 XX [device_id] [command] [control_id] [midi_type] [channel] [number] F7
    //
    // For now, throw an error indicating this feature is not yet available.
    // =========================================================================

    throw new Error(
      'Direct Sway programming is not yet supported. ' +
        'Export to .midiremote and import via Cubase/Sway software instead.'
    );
  }
}

// ============================================================================
// Singleton Instance
// ============================================================================

let transportInstance: SwayConfigTransport | null = null;

export function getSwayConfigTransport(): SwayConfigTransport {
  if (!transportInstance) {
    transportInstance = new SwayConfigTransportImpl();
  }
  return transportInstance;
}

// ============================================================================
// Utility: Check if Sway is connected
// ============================================================================

export function isSwayConnected(
  inputs: Array<{ name: string }>,
  outputs: Array<{ name: string }>
): boolean {
  const swayPattern = /sway|audima/i;

  const hasInput = inputs.some((p) => swayPattern.test(p.name));
  const hasOutput = outputs.some((p) => swayPattern.test(p.name));

  return hasInput && hasOutput;
}
