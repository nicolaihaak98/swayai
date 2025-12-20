/**
 * Device Ingestion Service
 *
 * Handles AI-powered extraction of device definitions from manuals and documentation.
 * This is the boundary where Gemini (or another LLM) integration will be plugged in.
 */

import type { Device, DeviceControl, MidiMessageSpec, DeviceIngestionInput, DeviceIngestionResult } from '../domain/types';

// ============================================================================
// Service Interface
// ============================================================================

export interface DeviceIngestionService {
  /**
   * Extract a device definition from manual text or MIDI implementation chart.
   * This is where the AI/LLM call will be made.
   */
  extractDeviceDefinitionFromManual(input: DeviceIngestionInput): Promise<DeviceIngestionResult>;

  /**
   * Parse a MIDI implementation chart text into controls.
   * Can be done with simpler pattern matching for structured charts.
   */
  parseMidiImplementationChart(text: string): Promise<DeviceControl[]>;
}

// ============================================================================
// Stub Implementation
// ============================================================================

/**
 * Stub implementation of the device ingestion service.
 * Replace the extractWithAI function with actual Gemini API calls.
 */
export class StubDeviceIngestionService implements DeviceIngestionService {
  async extractDeviceDefinitionFromManual(
    input: DeviceIngestionInput
  ): Promise<DeviceIngestionResult> {
    // =========================================================================
    // TODO: Replace this stub with actual Gemini API call
    //
    // Example integration point:
    //
    // const response = await fetch('https://generativelanguage.googleapis.com/v1/models/gemini-pro:generateContent', {
    //   method: 'POST',
    //   headers: {
    //     'Content-Type': 'application/json',
    //     'Authorization': `Bearer ${GEMINI_API_KEY}`,
    //   },
    //   body: JSON.stringify({
    //     contents: [{
    //       parts: [{
    //         text: buildPrompt(input.text, input.deviceName),
    //       }]
    //     }],
    //   }),
    // });
    //
    // const result = await response.json();
    // const extractedDevice = parseGeminiResponse(result);
    // =========================================================================

    console.log('[DeviceIngestionService] Stub called with input:', {
      textLength: input.text.length,
      fileName: input.fileName,
      deviceName: input.deviceName,
    });

    // Return a placeholder device
    const placeholderDevice: Device = {
      id: `ai_${Date.now()}`,
      name: input.deviceName || 'Unknown Device',
      manufacturer: input.manufacturer || 'Unknown',
      description: 'Device definition extracted from manual (stub)',
      deviceKind: 'synth',
      controls: await this.extractControlsFromText(input.text),
      source: 'ai_generated',
      metadata: {
        extractionSource: input.fileName,
        extractionTimestamp: new Date().toISOString(),
      },
    };

    return {
      device: placeholderDevice,
      confidence: 0.5, // Low confidence for stub
      warnings: ['This is a stub implementation. Actual AI extraction not yet configured.'],
    };
  }

  async parseMidiImplementationChart(text: string): Promise<DeviceControl[]> {
    // Simple pattern-based extraction for common MIDI chart formats
    const controls: DeviceControl[] = [];
    const lines = text.split('\n');

    // Common patterns in MIDI implementation charts:
    // "CC 1   Modulation   0-127"
    // "CC 74  Filter Cutoff   0-127"
    // "Note 36   Kick Drum"

    const ccPattern = /CC\s*(\d+)\s+([A-Za-z0-9\s]+?)\s+(\d+)\s*[-–]\s*(\d+)/gi;
    const notePattern = /Note\s*(\d+)\s+([A-Za-z0-9\s]+)/gi;

    let match;

    // Extract CC controls
    while ((match = ccPattern.exec(text)) !== null) {
      const ccNumber = parseInt(match[1], 10);
      const name = match[2].trim();
      const min = parseInt(match[3], 10);
      const max = parseInt(match[4], 10);

      controls.push({
        id: `cc_${ccNumber}`,
        name,
        type: 'knob',
        midiOutput: [
          {
            kind: 'cc',
            channel: 1,
            number: ccNumber,
            min,
            max,
          },
        ],
      });
    }

    // Extract Note controls
    while ((match = notePattern.exec(text)) !== null) {
      const noteNumber = parseInt(match[1], 10);
      const name = match[2].trim();

      controls.push({
        id: `note_${noteNumber}`,
        name,
        type: 'pad',
        midiOutput: [
          {
            kind: 'note',
            channel: 1,
            number: noteNumber,
            min: 0,
            max: 127,
          },
        ],
        momentary: true,
      });
    }

    return controls;
  }

  /**
   * Attempt to extract controls from unstructured text.
   * This is a simplified heuristic - the real implementation would use AI.
   */
  private async extractControlsFromText(text: string): Promise<DeviceControl[]> {
    // Try pattern-based extraction first
    const patternControls = await this.parseMidiImplementationChart(text);
    if (patternControls.length > 0) {
      return patternControls;
    }

    // Return empty if no patterns found
    return [];
  }
}

// ============================================================================
// Prompt Templates (for future AI integration)
// ============================================================================

export const DEVICE_EXTRACTION_PROMPT = `
You are a MIDI expert analyzing a device manual or MIDI implementation chart.
Extract all MIDI-controllable parameters and create a structured device definition.

For each control/parameter found, extract:
1. Name (human-readable name)
2. Type (CC, Note, NRPN, Program Change, Pitch Bend, etc.)
3. MIDI Channel (if specified, default to 1)
4. Number (CC number, Note number, etc.)
5. Value Range (min-max, default 0-127)
6. Description (what the parameter controls)
7. Category (Filter, Envelope, Oscillator, Effects, etc.)

Return the result as JSON in this format:
{
  "deviceName": "string",
  "manufacturer": "string",
  "deviceKind": "synth" | "controller" | "fx" | "drum_machine" | "sampler",
  "controls": [
    {
      "name": "string",
      "type": "cc" | "note" | "nrpn" | "program" | "pitchbend",
      "channel": number,
      "number": number,
      "min": number,
      "max": number,
      "description": "string",
      "category": "string"
    }
  ]
}

Document text:
---
{{TEXT}}
---

Extract all MIDI parameters and return valid JSON:
`;

// ============================================================================
// Factory
// ============================================================================

let serviceInstance: DeviceIngestionService | null = null;

export function getDeviceIngestionService(): DeviceIngestionService {
  if (!serviceInstance) {
    serviceInstance = new StubDeviceIngestionService();
  }
  return serviceInstance;
}

/**
 * Replace the default service with a custom implementation.
 * Use this to inject the actual Gemini-powered service.
 */
export function setDeviceIngestionService(service: DeviceIngestionService): void {
  serviceInstance = service;
}
