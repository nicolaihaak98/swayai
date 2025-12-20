/**
 * Device Extraction Service
 *
 * AI-powered extraction of MIDI parameters from device manuals.
 * Uses a copy/paste workflow with Claude or Gemini (no API keys needed).
 */

import type { DeviceTemplate, MidiParameter, MidiParameterType } from '../domain/device-library-types';
import { validateDeviceTemplate } from '../domain/device-library-types';

// ============================================================================
// Extraction Prompt Template
// ============================================================================

export const EXTRACTION_PROMPT = `You are a MIDI implementation chart parser. I will provide you with content from a synthesizer/device manual that contains MIDI CC (Control Change) mappings and parameter information.

Your task is to extract ALL MIDI mappings and output them in the following JSON format:

\`\`\`json
{
  "device": {
    "name": "Device Name",
    "manufacturer": "Manufacturer Name",
    "model": "Model Number (optional)",
    "description": "Brief description (optional)",
    "deviceType": "synth",
    "tags": ["analog", "monophonic", "etc"]
  },
  "parameters": [
    {
      "name": "Filter Cutoff",
      "type": "CC",
      "number": 74,
      "channel": 1,
      "min": 0,
      "max": 127,
      "category": "Filter",
      "description": "Controls the filter cutoff frequency",
      "recommended": true,
      "recommendedOrder": 1
    }
  ]
}
\`\`\`

## Rules:

1. **Extract ALL parameters** - Don't skip any MIDI CC, NRPN, or controllable parameters
2. **Use exact names** from the manual for parameter names
3. **Determine the type correctly**:
   - "CC" for Control Change (most common, CC 0-127)
   - "NRPN" for Non-Registered Parameter Number (use \`number\` for MSB, \`numberLsb\` for LSB)
   - "Note" for note on/off triggers
   - "PitchBend" for pitch bend
   - "Aftertouch" for channel pressure
   - "ProgramChange" for program changes

4. **Assign categories** logically:
   - "Filter" - Cutoff, Resonance, Filter Envelope, Filter Type
   - "Oscillator" - Waveform, Pitch, Detune, PWM
   - "Envelope" - Attack, Decay, Sustain, Release (ADSR)
   - "LFO" - Rate, Depth, Shape, Destination
   - "Amp" - Volume, Pan, Gain
   - "Effects" - Reverb, Delay, Chorus, Distortion
   - "Modulation" - Mod Wheel, Mod Sources
   - "Performance" - Glide, Portamento, Arp
   - "Global" - Master Volume, Tuning, MIDI Channel
   - "Other" - Everything else

5. **Mark recommended parameters** (set \`recommended: true\`) for the 8-16 most useful parameters for live performance. Typically:
   - Filter Cutoff (#1)
   - Filter Resonance (#2)
   - Oscillator parameters (#3-4)
   - Envelope parameters (#5-8)
   - LFO parameters (#9-12)
   - Effects (#13-16)

6. **Set recommendedOrder** (1-16) for recommended parameters to define the default assignment order

7. **Device type** should be one of: "synth", "plugin", "daw", "fx", "drum_machine", "sampler", "other"

8. **Tags** should include relevant descriptors: "analog", "digital", "monophonic", "polyphonic", "bass", "lead", "pad", manufacturer name, etc.

## Example Output:

For a Moog synthesizer, you might output:

\`\`\`json
{
  "device": {
    "name": "Subsequent 37",
    "manufacturer": "Moog",
    "model": "Subsequent 37",
    "description": "Paraphonic analog synthesizer",
    "deviceType": "synth",
    "tags": ["analog", "paraphonic", "moog", "bass", "lead"]
  },
  "parameters": [
    {
      "name": "Filter Cutoff",
      "type": "CC",
      "number": 74,
      "channel": 1,
      "min": 0,
      "max": 127,
      "category": "Filter",
      "recommended": true,
      "recommendedOrder": 1
    },
    {
      "name": "Filter Resonance",
      "type": "CC",
      "number": 71,
      "channel": 1,
      "min": 0,
      "max": 127,
      "category": "Filter",
      "recommended": true,
      "recommendedOrder": 2
    }
  ]
}
\`\`\`

**IMPORTANT**: Output ONLY valid JSON. No explanations, no markdown outside the JSON block, just the JSON object.

---

Here is the manual content to parse:

`;

// ============================================================================
// Prompt Generation
// ============================================================================

export function generateExtractionPrompt(manualContent?: string): string {
  if (manualContent) {
    return EXTRACTION_PROMPT + manualContent;
  }
  return EXTRACTION_PROMPT;
}

export function copyPromptToClipboard(manualContent?: string): Promise<void> {
  const prompt = generateExtractionPrompt(manualContent);
  return navigator.clipboard.writeText(prompt);
}

// ============================================================================
// JSON Parsing & Validation
// ============================================================================

export interface ParseResult {
  success: boolean;
  template?: DeviceTemplate;
  errors: string[];
  warnings: string[];
}

export function parseExtractedJson(jsonString: string): ParseResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Try to extract JSON from markdown code blocks
  let cleanJson = jsonString.trim();

  // Remove markdown code block if present
  const jsonMatch = cleanJson.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (jsonMatch) {
    cleanJson = jsonMatch[1].trim();
  }

  // Parse JSON
  let parsed: any;
  try {
    parsed = JSON.parse(cleanJson);
  } catch (err) {
    return {
      success: false,
      errors: [`Invalid JSON: ${err instanceof Error ? err.message : 'Parse error'}`],
      warnings: [],
    };
  }

  // Validate structure
  if (!parsed.device) {
    errors.push('Missing "device" object');
  }
  if (!parsed.parameters || !Array.isArray(parsed.parameters)) {
    errors.push('Missing or invalid "parameters" array');
  }

  if (errors.length > 0) {
    return { success: false, errors, warnings };
  }

  // Normalize and validate
  const template: DeviceTemplate = {
    device: {
      name: parsed.device.name || 'Unknown Device',
      manufacturer: parsed.device.manufacturer || 'Unknown',
      model: parsed.device.model,
      description: parsed.device.description,
      deviceType: normalizeDeviceType(parsed.device.deviceType),
      tags: Array.isArray(parsed.device.tags) ? parsed.device.tags : [],
      imageUrl: parsed.device.imageUrl,
      manualUrl: parsed.device.manualUrl,
      websiteUrl: parsed.device.websiteUrl,
    },
    parameters: parsed.parameters.map((p: any, index: number) => normalizeParameter(p, index, warnings)),
  };

  // Validate the template
  const validation = validateDeviceTemplate(template);
  errors.push(...validation.errors);
  warnings.push(...validation.warnings);

  return {
    success: errors.length === 0,
    template,
    errors,
    warnings,
  };
}

// ============================================================================
// Normalization Helpers
// ============================================================================

function normalizeDeviceType(type: string | undefined): DeviceTemplate['device']['deviceType'] {
  const normalized = type?.toLowerCase();
  const validTypes = ['synth', 'plugin', 'daw', 'fx', 'drum_machine', 'sampler', 'other'];

  if (normalized && validTypes.includes(normalized)) {
    return normalized as DeviceTemplate['device']['deviceType'];
  }

  // Try to infer from common variations
  if (normalized?.includes('synth')) return 'synth';
  if (normalized?.includes('plugin') || normalized?.includes('vst')) return 'plugin';
  if (normalized?.includes('daw') || normalized?.includes('ableton') || normalized?.includes('logic')) return 'daw';
  if (normalized?.includes('effect') || normalized?.includes('fx') || normalized?.includes('pedal')) return 'fx';
  if (normalized?.includes('drum')) return 'drum_machine';
  if (normalized?.includes('sampler')) return 'sampler';

  return 'synth'; // Default
}

function normalizeParameterType(type: string | undefined): MidiParameterType {
  const normalized = type?.toUpperCase();

  switch (normalized) {
    case 'CC':
    case 'CONTROLCHANGE':
    case 'CONTROL CHANGE':
      return 'CC';
    case 'NRPN':
      return 'NRPN';
    case 'RPN':
      return 'RPN';
    case 'NOTE':
    case 'NOTEON':
    case 'NOTE ON':
      return 'Note';
    case 'PITCHBEND':
    case 'PITCH BEND':
    case 'PITCH':
      return 'PitchBend';
    case 'AFTERTOUCH':
    case 'CHANNELPRESSURE':
    case 'CHANNEL PRESSURE':
      return 'Aftertouch';
    case 'POLYAFTERTOUCH':
    case 'POLY AFTERTOUCH':
    case 'POLYPHONIC AFTERTOUCH':
      return 'PolyAftertouch';
    case 'PROGRAMCHANGE':
    case 'PROGRAM CHANGE':
    case 'PC':
      return 'ProgramChange';
    default:
      return 'CC';
  }
}

function normalizeParameter(
  param: any,
  index: number,
  warnings: string[]
): Omit<MidiParameter, 'id' | 'deviceId'> {
  // Validate and normalize number
  let number = parseInt(param.number, 10);
  if (isNaN(number) || number < 0) {
    warnings.push(`Parameter ${index + 1}: Invalid number "${param.number}", defaulting to ${index}`);
    number = index;
  }

  // Validate channel
  let channel = parseInt(param.channel, 10);
  if (isNaN(channel) || channel < 1 || channel > 16) {
    channel = 1;
  }

  // Validate min/max
  let min = parseInt(param.min, 10);
  let max = parseInt(param.max, 10);
  if (isNaN(min)) min = 0;
  if (isNaN(max)) max = 127;

  return {
    name: param.name || `Parameter ${index + 1}`,
    type: normalizeParameterType(param.type),
    number,
    numberLsb: param.numberLsb !== undefined ? parseInt(param.numberLsb, 10) : undefined,
    channel,
    min,
    max,
    defaultValue: param.defaultValue !== undefined ? parseInt(param.defaultValue, 10) : undefined,
    category: param.category || 'Other',
    description: param.description,
    recommended: Boolean(param.recommended),
    recommendedOrder: param.recommendedOrder !== undefined ? parseInt(param.recommendedOrder, 10) : undefined,
    displayName: param.displayName,
  };
}

// ============================================================================
// Quick Manual Entry (without AI)
// ============================================================================

export interface QuickEntryParameter {
  name: string;
  cc: number;
  channel?: number;
  category?: string;
}

export function createDeviceFromQuickEntry(
  deviceName: string,
  manufacturer: string,
  parameters: QuickEntryParameter[]
): DeviceTemplate {
  return {
    device: {
      name: deviceName,
      manufacturer,
      deviceType: 'synth',
      tags: [],
    },
    parameters: parameters.map((p, index) => ({
      name: p.name,
      type: 'CC' as const,
      number: p.cc,
      channel: p.channel || 1,
      min: 0,
      max: 127,
      category: p.category || 'Other',
      recommended: index < 16,
      recommendedOrder: index < 16 ? index + 1 : undefined,
    })),
  };
}
