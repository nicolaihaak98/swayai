/**
 * Sway Project File Utilities
 *
 * Import and export .swayproj files (JSON format).
 * The binary .swayproj format is handled by the official Sway software;
 * we work with the JSON representation.
 */

import type { SwayProject } from '../domain/sway-types';

// ============================================================================
// Import
// ============================================================================

/**
 * Parse a .swayproj.json file
 */
export function parseSwayProject(jsonString: string): SwayProject {
  try {
    const data = JSON.parse(jsonString);

    // Validate basic structure
    if (!data.banks || !Array.isArray(data.banks)) {
      throw new Error('Invalid swayproj: missing banks array');
    }

    if (typeof data.selectedBankIndex !== 'number') {
      data.selectedBankIndex = 0;
    }

    if (typeof data.selectedPresetIndex !== 'number') {
      data.selectedPresetIndex = 0;
    }

    // Validate each bank has presets
    for (let i = 0; i < data.banks.length; i++) {
      const bank = data.banks[i];
      if (!bank.presets || !Array.isArray(bank.presets)) {
        throw new Error(`Invalid swayproj: bank ${i} missing presets array`);
      }
    }

    return data as SwayProject;
  } catch (error) {
    if (error instanceof SyntaxError) {
      throw new Error('Invalid JSON format in swayproj file');
    }
    throw error;
  }
}

/**
 * Import a swayproj file from a File object
 */
export async function importSwayProject(file: File): Promise<SwayProject> {
  const text = await file.text();
  return parseSwayProject(text);
}

// ============================================================================
// Export
// ============================================================================

/**
 * Serialize a SwayProject to JSON string
 */
export function serializeSwayProject(project: SwayProject, pretty: boolean = true): string {
  return JSON.stringify(project, null, pretty ? 2 : 0);
}

/**
 * Export a SwayProject as a downloadable file
 */
export function exportSwayProject(
  project: SwayProject,
  filename: string = 'SwayProject.swayproj.json'
): void {
  const json = serializeSwayProject(project);
  const blob = new Blob([json], { type: 'application/json' });
  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ============================================================================
// Validation
// ============================================================================

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

/**
 * Validate a SwayProject structure
 */
export function validateSwayProject(project: SwayProject): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  // Check banks
  if (!project.banks || project.banks.length === 0) {
    errors.push('Project has no banks');
  } else if (project.banks.length !== 6) {
    warnings.push(`Expected 6 banks, found ${project.banks.length}`);
  }

  // Check each bank
  project.banks.forEach((bank, bankIndex) => {
    if (!bank.presets || bank.presets.length === 0) {
      errors.push(`Bank ${bankIndex + 1} has no presets`);
    } else if (bank.presets.length !== 6) {
      warnings.push(`Bank ${bankIndex + 1}: expected 6 presets, found ${bank.presets.length}`);
    }

    // Check each preset
    bank.presets.forEach((preset, presetIndex) => {
      if (!preset.name) {
        warnings.push(`Bank ${bankIndex + 1}, Preset ${presetIndex + 1}: missing name`);
      }

      if (!preset.playableLayout) {
        errors.push(`Bank ${bankIndex + 1}, Preset ${presetIndex + 1}: missing playableLayout`);
      } else {
        const layout = preset.playableLayout;

        if (layout.regions !== layout.regionOptions?.length) {
          errors.push(
            `Bank ${bankIndex + 1}, Preset ${presetIndex + 1}: ` +
            `regions count (${layout.regions}) doesn't match regionOptions length (${layout.regionOptions?.length})`
          );
        }

        // Validate region options
        layout.regionOptions?.forEach((region, regionIndex) => {
          // Check CC values are in valid range
          region.modX.forEach((cc, hand) => {
            if (cc !== -1 && (cc < 0 || cc > 127)) {
              errors.push(
                `Region ${regionIndex + 1}: invalid modX CC ${cc} for hand ${hand + 1}`
              );
            }
          });

          region.modY.forEach((cc, hand) => {
            if (cc !== -1 && (cc < 0 || cc > 127)) {
              errors.push(
                `Region ${regionIndex + 1}: invalid modY CC ${cc} for hand ${hand + 1}`
              );
            }
          });

          // Check channels are in valid range (0-15)
          region.channelX.forEach((ch, hand) => {
            if (ch < 0 || ch > 15) {
              errors.push(
                `Region ${regionIndex + 1}: invalid channelX ${ch} for hand ${hand + 1}`
              );
            }
          });

          region.channelY.forEach((ch, hand) => {
            if (ch < 0 || ch > 15) {
              errors.push(
                `Region ${regionIndex + 1}: invalid channelY ${ch} for hand ${hand + 1}`
              );
            }
          });
        });
      }
    });
  });

  // Check selected indices are valid
  if (project.selectedBankIndex < 0 || project.selectedBankIndex >= project.banks.length) {
    warnings.push(`Invalid selectedBankIndex: ${project.selectedBankIndex}`);
  }

  const selectedBank = project.banks[project.selectedBankIndex];
  if (selectedBank && (project.selectedPresetIndex < 0 || project.selectedPresetIndex >= selectedBank.presets.length)) {
    warnings.push(`Invalid selectedPresetIndex: ${project.selectedPresetIndex}`);
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

// ============================================================================
// Utilities
// ============================================================================

/**
 * Get a preset by bank and preset index
 */
export function getPreset(
  project: SwayProject,
  bankIndex: number,
  presetIndex: number
) {
  return project.banks[bankIndex]?.presets[presetIndex] ?? null;
}

/**
 * Get the currently selected preset
 */
export function getSelectedPreset(project: SwayProject) {
  return getPreset(project, project.selectedBankIndex, project.selectedPresetIndex);
}

/**
 * Clone a project (deep copy)
 */
export function cloneProject(project: SwayProject): SwayProject {
  return JSON.parse(JSON.stringify(project));
}

/**
 * Clone a preset (deep copy)
 */
export function clonePreset(preset: SwayProject['banks'][0]['presets'][0]) {
  return JSON.parse(JSON.stringify(preset));
}
