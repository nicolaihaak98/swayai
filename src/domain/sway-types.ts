/**
 * Sway Domain Types
 *
 * Type definitions matching the native .swayproj format.
 * The Sway is an infrared motion-tracking controller that projects
 * an invisible grid into space above its sensor bar.
 */

// ============================================================================
// Color
// ============================================================================

export interface SwayColor {
  red: number;    // 0-255
  green: number;  // 0-255
  blue: number;   // 0-255
}

// ============================================================================
// Region Modes
// ============================================================================

export type RegionBaseMode =
  | 'Modulation'   // Sends CC based on hand position
  | 'PlayNotes'    // Triggers notes when hand enters
  | 'OnOff';       // Toggle behavior

export type ChordType =
  | 'Unison'
  | 'Major'
  | 'Minor'
  | 'Diminished'
  | 'Augmented'
  | 'Sus2'
  | 'Sus4'
  | 'Major7'
  | 'Minor7'
  | 'Dom7'
  | 'Custom';

export type NoteName =
  | 'C' | 'C#' | 'D' | 'D#' | 'E' | 'F'
  | 'F#' | 'G' | 'G#' | 'A' | 'A#' | 'B'
  | 'NaN';  // No note assigned

// ============================================================================
// Region Dimension (physical bounds in the tracking space)
// ============================================================================

export interface RegionDimension {
  start: [number, number];  // [x, y] grid position
  height: number;
  width: number;
}

// ============================================================================
// Region Options (MIDI configuration for a single region)
// ============================================================================

export interface RegionOptions {
  exist: boolean;
  baseMode: RegionBaseMode;

  // Active state for [firstHand, secondHand]
  active: [boolean, boolean];

  // Physical bounds in the tracking space (units unclear, possibly cm)
  xMin: number;
  yMin: number;
  xMax: number;
  yMax: number;

  // Note trigger threshold (-1 = disabled)
  noteTriggerThreshold: number;

  // CC assignments for X (horizontal) motion: [firstHandCC, secondHandCC]
  // -1 means disabled
  modX: [number, number];

  // CC assignments for Y (vertical/distance) motion: [firstHandCC, secondHandCC]
  modY: [number, number];

  // Special modulation CCs
  vibratoCc: number;  // -1 = disabled
  pulseCc: number;    // -1 = disabled

  // Chord/note configuration
  chordNotes: number[];  // Array of 15 MIDI note numbers (-1 = unused)
  note: NoteName;
  octave: number;        // 0-10
  numNotes: number;      // How many notes in the chord

  // MIDI channels for X motion: [firstHandChannel, secondHandChannel] (0-based)
  channelX: [number, number];

  // MIDI channels for Y motion: [firstHandChannel, secondHandChannel] (0-based)
  channelY: [number, number];

  // MIDI channels for notes: array of 15 channels (-1 = unused)
  channelForNotes: number[];

  // Chord settings
  inversion: number;  // 0, 1, 2, etc.
  chord: ChordType;

  // LED colors (gradient from -> to based on hand position)
  fromColor: SwayColor;
  toColor: SwayColor;

  // MPE (MIDI Polyphonic Expression) mode
  mpe: boolean;

  // LED strip range for this region
  ledNumStart: number;
  ledNumEnd: number;

  // Behavior flags
  zeroMod: boolean;         // Reset modulation to zero when hand leaves
  invertAxial: boolean;     // Invert the axis
  retriggerMotion: boolean; // Retrigger notes on motion

  // Aftertouch CC (-1 = disabled)
  afterTouch: number;
}

// ============================================================================
// Playable Layout (the grid configuration for a preset)
// ============================================================================

export interface PlayableLayout {
  // Grid dimensions [columns, rows]
  dimensions: [number, number];

  // Number of regions
  regions: number;

  // Physical bounds for each region
  regionDimensions: RegionDimension[];

  // MIDI configuration for each region
  regionOptions: RegionOptions[];
}

// ============================================================================
// Preset (a single configuration, 6 per bank)
// ============================================================================

export interface SwayPreset {
  name: string;
  scale: string;  // "Custom", "Major", "Minor", etc.
  playableLayout: PlayableLayout;
}

// ============================================================================
// Bank (contains 6 presets)
// ============================================================================

export interface SwayBank {
  presets: SwayPreset[];
}

// ============================================================================
// Project (the root .swayproj structure)
// ============================================================================

export interface SwayProject {
  banks: SwayBank[];
  selectedBankIndex: number;
  selectedPresetIndex: number;
}

// ============================================================================
// Layout Template (predefined grid arrangements)
// ============================================================================

export interface LayoutTemplate {
  id: string;
  name: string;
  dimensions: [number, number];  // [columns, rows]
  regions: number;
  preview: string;  // SVG or visual representation
}

// Predefined layouts based on the Sway software
export const LAYOUT_TEMPLATES: LayoutTemplate[] = [
  { id: '1x1', name: 'Single', dimensions: [1, 1], regions: 1, preview: '1x1' },
  { id: '2x1', name: '2 Horizontal', dimensions: [2, 1], regions: 2, preview: '2x1' },
  { id: '1x2', name: '2 Vertical', dimensions: [1, 2], regions: 2, preview: '1x2' },
  { id: '2x2', name: '2x2 Grid', dimensions: [2, 2], regions: 4, preview: '2x2' },
  { id: '3x1', name: '3 Horizontal', dimensions: [3, 1], regions: 3, preview: '3x1' },
  { id: '1x3', name: '3 Vertical', dimensions: [1, 3], regions: 3, preview: '1x3' },
  { id: '3x2', name: '3x2 Grid', dimensions: [3, 2], regions: 6, preview: '3x2' },
  { id: '2x3', name: '2x3 Grid', dimensions: [2, 3], regions: 6, preview: '2x3' },
  { id: '4x1', name: '4 Horizontal', dimensions: [4, 1], regions: 4, preview: '4x1' },
  { id: '1x4', name: '4 Vertical', dimensions: [1, 4], regions: 4, preview: '1x4' },
  { id: '4x2', name: '4x2 Grid', dimensions: [4, 2], regions: 8, preview: '4x2' },
  { id: '2x4', name: '2x4 Grid', dimensions: [2, 4], regions: 8, preview: '2x4' },
  { id: '3x3', name: '3x3 Grid', dimensions: [3, 3], regions: 9, preview: '3x3' },
  { id: '4x3', name: '4x3 Grid', dimensions: [4, 3], regions: 12, preview: '4x3' },
  { id: '3x4', name: '3x4 Grid', dimensions: [3, 4], regions: 12, preview: '3x4' },
  { id: '4x4', name: '4x4 Grid', dimensions: [4, 4], regions: 16, preview: '4x4' },
];

// ============================================================================
// Default Region Options Factory
// ============================================================================

export function createDefaultRegionOptions(
  xMin: number,
  yMin: number,
  xMax: number,
  yMax: number,
  ledStart: number,
  ledEnd: number
): RegionOptions {
  return {
    exist: true,
    baseMode: 'Modulation',
    active: [false, false],
    xMin,
    yMin,
    xMax,
    yMax,
    noteTriggerThreshold: -1,
    modX: [-1, -1],
    modY: [-1, -1],
    vibratoCc: -1,
    pulseCc: -1,
    chordNotes: Array(15).fill(-1),
    note: 'NaN',
    octave: 4,
    numNotes: 0,
    channelX: [0, 0],
    channelY: [0, 0],
    channelForNotes: Array(15).fill(-1),
    inversion: 0,
    chord: 'Unison',
    fromColor: { red: 120, green: 30, blue: 0 },
    toColor: { red: 127, green: 70, blue: 0 },
    mpe: false,
    ledNumStart: ledStart,
    ledNumEnd: ledEnd,
    zeroMod: false,
    invertAxial: false,
    retriggerMotion: false,
    afterTouch: -1,
  };
}

// ============================================================================
// Default Preset Factory
// ============================================================================

export function createDefaultPreset(name: string = 'New Preset'): SwayPreset {
  // Default to 2x2 grid
  const cols = 2;
  const rows = 2;
  const regions = cols * rows;

  // Sway sensor bar dimensions (approximate)
  const totalWidth = 41.43;
  const totalHeight = 36;
  const regionWidth = totalWidth / cols;
  const regionHeight = totalHeight / rows;
  const ledsPerRegion = Math.floor(80 / regions);

  const regionDimensions: RegionDimension[] = [];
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
      const ledEnd = (regionIndex + 1) * ledsPerRegion;

      regionOptions.push(
        createDefaultRegionOptions(xMin, yMin, xMax, yMax, ledStart, ledEnd)
      );

      regionIndex++;
    }
  }

  return {
    name,
    scale: 'Custom',
    playableLayout: {
      dimensions: [cols, rows],
      regions,
      regionDimensions,
      regionOptions,
    },
  };
}

// ============================================================================
// Default Bank Factory
// ============================================================================

export function createDefaultBank(): SwayBank {
  return {
    presets: [
      createDefaultPreset('Preset 1'),
      createDefaultPreset('Preset 2'),
      createDefaultPreset('Preset 3'),
      createDefaultPreset('Preset 4'),
      createDefaultPreset('Preset 5'),
      createDefaultPreset('Preset 6'),
    ],
  };
}

// ============================================================================
// Default Project Factory
// ============================================================================

export function createDefaultProject(): SwayProject {
  return {
    banks: [
      createDefaultBank(),
      createDefaultBank(),
      createDefaultBank(),
      createDefaultBank(),
      createDefaultBank(),
      createDefaultBank(),
    ],
    selectedBankIndex: 0,
    selectedPresetIndex: 0,
  };
}
