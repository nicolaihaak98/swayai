/**
 * Sway Project Store (Zustand)
 *
 * Central state management for the Sway configuration tool.
 */

import { create } from 'zustand';
import { devtools, persist } from 'zustand/middleware';
import type {
  SwayProject,
  SwayPreset,
  SwayBank,
  RegionOptions,
  PlayableLayout,
  LayoutTemplate,
} from '../domain/sway-types';
import {
  createDefaultProject,
  createDefaultPreset,
  createDefaultRegionOptions,
  LAYOUT_TEMPLATES,
} from '../domain/sway-types';
import { cloneProject, clonePreset } from '../utils/swayproj';

// ============================================================================
// Store State Types
// ============================================================================

interface SwayState {
  // The project data
  project: SwayProject;

  // UI state
  selectedRegionIndex: number | null;
  isEditing: boolean;
  hasUnsavedChanges: boolean;

  // File state
  currentFileName: string | null;

  // Actions - Project
  setProject: (project: SwayProject) => void;
  resetProject: () => void;

  // Actions - Bank/Preset selection
  selectBank: (bankIndex: number) => void;
  selectPreset: (presetIndex: number) => void;

  // Actions - Preset editing
  updatePresetName: (name: string) => void;
  updatePresetLayout: (template: LayoutTemplate) => void;

  // Actions - Region selection
  selectRegion: (regionIndex: number | null) => void;

  // Actions - Region editing
  updateRegionOptions: (regionIndex: number, updates: Partial<RegionOptions>) => void;
  updateRegionModX: (regionIndex: number, hand: 0 | 1, cc: number) => void;
  updateRegionModY: (regionIndex: number, hand: 0 | 1, cc: number) => void;
  updateRegionChannelX: (regionIndex: number, hand: 0 | 1, channel: number) => void;
  updateRegionChannelY: (regionIndex: number, hand: 0 | 1, channel: number) => void;
  updateRegionMode: (regionIndex: number, mode: RegionOptions['baseMode']) => void;
  updateRegionColor: (regionIndex: number, which: 'from' | 'to', color: RegionOptions['fromColor']) => void;

  // Actions - File operations
  setFileName: (name: string | null) => void;
  markSaved: () => void;
}

// ============================================================================
// Store Implementation
// ============================================================================

export const useSwayStore = create<SwayState>()(
  devtools(
    persist(
      (set, get) => ({
        // Initial state
        project: createDefaultProject(),
        selectedRegionIndex: null,
        isEditing: false,
        hasUnsavedChanges: false,
        currentFileName: null,

        // Project actions
        setProject: (project) =>
          set({
            project,
            selectedRegionIndex: null,
            hasUnsavedChanges: false,
          }),

        resetProject: () =>
          set({
            project: createDefaultProject(),
            selectedRegionIndex: null,
            hasUnsavedChanges: false,
            currentFileName: null,
          }),

        // Bank/Preset selection
        selectBank: (bankIndex) =>
          set((state) => ({
            project: {
              ...state.project,
              selectedBankIndex: bankIndex,
              selectedPresetIndex: 0, // Reset to first preset in new bank
            },
            selectedRegionIndex: null,
          })),

        selectPreset: (presetIndex) =>
          set((state) => ({
            project: {
              ...state.project,
              selectedPresetIndex: presetIndex,
            },
            selectedRegionIndex: null,
          })),

        // Preset editing
        updatePresetName: (name) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            preset.name = name;
            return { project: newProject, hasUnsavedChanges: true };
          }),

        updatePresetLayout: (template) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];

            // Create new layout based on template
            const [cols, rows] = template.dimensions;
            const regions = template.regions;

            // Sway sensor bar dimensions
            const totalWidth = 41.43;
            const totalHeight = 36;
            const regionWidth = totalWidth / cols;
            const regionHeight = totalHeight / rows;
            const ledsPerRegion = Math.floor(80 / regions);

            const regionDimensions: PlayableLayout['regionDimensions'] = [];
            const regionOptions: RegionOptions[] = [];

            let regionIndex = 0;
            for (let row = 0; row < rows; row++) {
              for (let col = 0; col < cols; col++) {
                regionDimensions.push({
                  start: [col, row],
                  height: 1,
                  width: 1,
                });

                const xMin = col * regionWidth;
                const xMax = (col + 1) * regionWidth;
                const yMin = row * regionHeight;
                const yMax = (row + 1) * regionHeight;
                const ledStart = regionIndex * ledsPerRegion;
                const ledEnd = Math.min((regionIndex + 1) * ledsPerRegion, 80);

                // Try to preserve existing region options if available
                const existingOptions = preset.playableLayout.regionOptions[regionIndex];
                if (existingOptions) {
                  regionOptions.push({
                    ...existingOptions,
                    xMin,
                    yMin,
                    xMax,
                    yMax,
                    ledNumStart: ledStart,
                    ledNumEnd: ledEnd,
                  });
                } else {
                  regionOptions.push(
                    createDefaultRegionOptions(xMin, yMin, xMax, yMax, ledStart, ledEnd)
                  );
                }

                regionIndex++;
              }
            }

            preset.playableLayout = {
              dimensions: [cols, rows],
              regions,
              regionDimensions,
              regionOptions,
            };

            return {
              project: newProject,
              hasUnsavedChanges: true,
              selectedRegionIndex: null,
            };
          }),

        // Region selection
        selectRegion: (regionIndex) => set({ selectedRegionIndex: regionIndex }),

        // Region editing
        updateRegionOptions: (regionIndex, updates) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              Object.assign(region, updates);
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        updateRegionModX: (regionIndex, hand, cc) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              region.modX[hand] = cc;
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        updateRegionModY: (regionIndex, hand, cc) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              region.modY[hand] = cc;
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        updateRegionChannelX: (regionIndex, hand, channel) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              region.channelX[hand] = channel;
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        updateRegionChannelY: (regionIndex, hand, channel) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              region.channelY[hand] = channel;
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        updateRegionMode: (regionIndex, mode) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              region.baseMode = mode;
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        updateRegionColor: (regionIndex, which, color) =>
          set((state) => {
            const newProject = cloneProject(state.project);
            const preset = newProject.banks[newProject.selectedBankIndex]
              .presets[newProject.selectedPresetIndex];
            const region = preset.playableLayout.regionOptions[regionIndex];

            if (region) {
              if (which === 'from') {
                region.fromColor = color;
              } else {
                region.toColor = color;
              }
            }

            return { project: newProject, hasUnsavedChanges: true };
          }),

        // File operations
        setFileName: (name) => set({ currentFileName: name }),
        markSaved: () => set({ hasUnsavedChanges: false }),
      }),
      {
        name: 'swayai-project-store',
        partialize: (state) => ({
          project: state.project,
          currentFileName: state.currentFileName,
        }),
      }
    ),
    { name: 'SwayStore' }
  )
);

// ============================================================================
// Selectors
// ============================================================================

export const useCurrentPreset = () =>
  useSwayStore((state) => {
    const { project } = state;
    return project.banks[project.selectedBankIndex]?.presets[project.selectedPresetIndex] ?? null;
  });

export const useCurrentLayout = () =>
  useSwayStore((state) => {
    const { project } = state;
    const preset = project.banks[project.selectedBankIndex]?.presets[project.selectedPresetIndex];
    return preset?.playableLayout ?? null;
  });

export const useSelectedRegion = () =>
  useSwayStore((state) => {
    const { project, selectedRegionIndex } = state;
    if (selectedRegionIndex === null) return null;

    const preset = project.banks[project.selectedBankIndex]?.presets[project.selectedPresetIndex];
    return preset?.playableLayout.regionOptions[selectedRegionIndex] ?? null;
  });

export const useRegionOptions = (regionIndex: number) =>
  useSwayStore((state) => {
    const { project } = state;
    const preset = project.banks[project.selectedBankIndex]?.presets[project.selectedPresetIndex];
    return preset?.playableLayout.regionOptions[regionIndex] ?? null;
  });
