# SwayAI

A web-based configuration tool for the [Audima Labs Sway](https://www.audimasway.com/) motion controller, featuring a shareable device library with AI-powered MIDI parameter extraction.

## Overview

SwayAI enhances the Sway configuration workflow by introducing a **Device Library** - a community-driven database of MIDI devices (synths, drum machines, plugins, DAW controls) with pre-configured parameter mappings. Instead of manually looking up CC numbers for every device, you build your library once and reuse it across all your Sway presets.

### Key Features

- **Visual Region Editor** - Configure your Sway's region grid with an intuitive interface matching the official software
- **Device Library** - Store and organize MIDI parameter definitions for all your gear
- **AI-Powered Extraction** - Use Claude or Gemini to automatically extract MIDI implementations from device manuals
- **Shareable Profiles** - Export/import device profiles as JSON to share with the community
- **Native Export** - Export `.swayproj` files compatible with the official Sway software

## How It Works

### 1. Configure Your Layout
Choose from preset grid layouts (1x1 to 4x4) and configure each region's behavior - Modulation, Play Notes, or On/Off modes.

### 2. Build Your Device Library
Add your MIDI devices to the library. You can:
- **AI Extract**: Paste a device's MIDI implementation chart into Claude/Gemini and get a ready-to-import JSON
- **Manual Import**: Import JSON device profiles shared by others
- **Manual Entry**: Add parameters one by one

### 3. Assign Parameters
Browse your device library, click a parameter like "Filter Cutoff", and it's instantly assigned to your selected Sway region.

### 4. Export & Transfer
Export your configuration as a `.swayproj.json` file, import it into the official Sway software, and transfer to your device.

## Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/swayai.git
cd swayai

# Install dependencies
npm install

# Start development server
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

## Tech Stack

- **Frontend**: React 19 + TypeScript + Vite
- **State Management**: Zustand with persistence
- **Database**: IndexedDB via Dexie.js (browser-based, no server required)
- **Styling**: Tailwind CSS
- **Icons**: Lucide React

## Project Structure

```
src/
├── components/
│   ├── devices/          # Device library UI
│   │   └── DeviceLibraryModal.tsx
│   └── sway/             # Sway configuration UI
│       ├── LayoutPicker.tsx
│       ├── RegionGrid.tsx
│       ├── RegionSettings.tsx
│       └── BankPresetSelector.tsx
├── domain/
│   ├── sway-types.ts           # Sway project types (.swayproj format)
│   └── device-library-types.ts # Device library types
├── hooks/
│   └── useDeviceLibrary.ts     # React hook for device library
├── services/
│   ├── deviceLibraryDb.ts      # IndexedDB operations via Dexie
│   └── deviceExtraction.ts     # AI extraction prompts
├── stores/
│   └── swayStore.ts            # Zustand store for Sway project
├── utils/
│   └── swayproj.ts             # .swayproj file import/export
└── public/
    └── device-templates/       # Seed device profiles
```

## Device Library

### Pre-loaded Devices

SwayAI comes with seed templates for common devices:
- **Generic Synth** - Universal MIDI CCs (CC74 Filter Cutoff, CC71 Resonance, etc.)
- **Moog Subsequent 37** - Full parameter set
- **Ableton Live Mixer** - DAW mixer and device controls

### Adding New Devices

#### AI Extraction (Recommended)
1. Click **Devices** → **AI Extract**
2. Copy the prompt and paste it into [Claude](https://claude.ai) or [Gemini](https://gemini.google.com)
3. Paste your device's MIDI implementation chart after the prompt
4. Copy the JSON output and paste it back into SwayAI
5. Click **Import Device**

#### Manual Import
1. Click **Devices** → **Import**
2. Upload a `.json` device profile

### Device Profile Format

```json
{
  "device": {
    "name": "My Synth",
    "manufacturer": "Manufacturer",
    "deviceType": "synth",
    "tags": ["analog", "monophonic"]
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
    }
  ]
}
```

## Data Persistence

SwayAI uses a three-layer storage strategy:
1. **IndexedDB** - Primary storage (survives page refresh)
2. **localStorage backup** - Automatic backup for recovery
3. **Seed templates** - Bundled defaults that can be re-loaded

Your data persists in your browser. For maximum safety, regularly export your device library as JSON.

## Development

```bash
# Run development server
npm run dev

# Type checking
npm run type-check

# Build for production
npm run build

# Preview production build
npm run preview
```

## Browser Compatibility

- **Chrome** 43+ (recommended)
- **Edge** 79+
- **Opera** 30+

## Roadmap

### v1.1 (In Progress)
- [ ] Settings/Config panel
- [ ] Gemini API key integration for automatic AI features
- [ ] AI-generated device overviews and descriptions
- [ ] Improved persistence options

### v2.0 (Planned)
- [ ] **Online Device Database** - Community-shared device profiles
- [ ] **Electron Desktop App** - Persistent storage, offline support, no browser cache issues
- [ ] **Chrome Extension** - Copy CC values from any webpage, universal device library access
- [ ] **Mobile Companion App** - Quick reference and basic editing on the go
- [ ] **Plugin API** - Allow other MIDI controller software to integrate the device library
- [ ] **Drag-and-Drop** - Drag parameters directly onto Sway regions
- [ ] **"Add to My Library"** - Browse shared devices and add to local collection

### Long-term Vision

Create a **single source of truth** for MIDI CC data and device definitions that can be used by:
- Hardware MIDI controller configurators
- DAW control surface setups
- Plugin parameter mapping tools
- Any software that needs structured MIDI device information

## Contributing

Contributions welcome! Especially:
- **Device profiles** - Share your synth/plugin parameter mappings
- **Bug reports** - Open an issue
- **Feature requests** - Open a discussion

### Sharing Device Profiles

1. Configure a device in SwayAI
2. Click **Export** in the device details
3. Share the JSON file or submit a PR to add it to `/public/device-templates/`

## Related Projects

- [Audima Labs Sway](https://www.audimasway.com/) - The motion controller this tool configures
- [Sway Discord](https://discord.gg/sway) - Community discussion

## License

MIT License - See [LICENSE](LICENSE) for details.

## Acknowledgments

- Audima Labs for creating the Sway
- The Sway Discord community for feedback and ideas
- Claude and Gemini for powering the AI parameter extraction
