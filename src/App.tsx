/**
 * SwayAI Main Application
 *
 * Web-based MIDI configuration tool for the Audima Labs Sway controller.
 */

import { useRef, useState } from 'react';
import { Zap, Upload, Download, FileText, RotateCcw, Library, Settings } from 'lucide-react';
import { LayoutPicker } from './components/sway/LayoutPicker';
import { RegionGrid } from './components/sway/RegionGrid';
import { RegionSettings } from './components/sway/RegionSettings';
import { BankPresetSelector } from './components/sway/BankPresetSelector';
import { DeviceLibraryModal } from './components/devices/DeviceLibraryModal';
import { ConfigModal } from './components/settings/ConfigModal';
import { useSwayStore } from './stores/swayStore';
import { importSwayProject, exportSwayProject } from './utils/swayproj';
import type { MidiParameter } from './domain/device-library-types';

function App() {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLibraryOpen, setIsLibraryOpen] = useState(false);
  const [isConfigOpen, setIsConfigOpen] = useState(false);

  const project = useSwayStore((state) => state.project);
  const setProject = useSwayStore((state) => state.setProject);
  const resetProject = useSwayStore((state) => state.resetProject);
  const setFileName = useSwayStore((state) => state.setFileName);
  const markSaved = useSwayStore((state) => state.markSaved);
  const currentFileName = useSwayStore((state) => state.currentFileName);
  const hasUnsavedChanges = useSwayStore((state) => state.hasUnsavedChanges);
  const selectedRegionIndex = useSwayStore((state) => state.selectedRegionIndex);
  const updateRegionModX = useSwayStore((state) => state.updateRegionModX);
  const updateRegionChannelX = useSwayStore((state) => state.updateRegionChannelX);

  // Handle parameter selection from device library
  const handleParameterSelect = (param: MidiParameter) => {
    if (selectedRegionIndex === null) {
      alert('Please select a region first');
      return;
    }
    // Assign to first hand X axis by default
    updateRegionModX(selectedRegionIndex, 0, param.number);
    updateRegionChannelX(selectedRegionIndex, 0, param.channel - 1); // Convert to 0-based
  };

  const handleImport = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const imported = await importSwayProject(file);
      setProject(imported);
      setFileName(file.name);
      markSaved();
    } catch (error) {
      console.error('Failed to import project:', error);
      alert(`Failed to import project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }

    // Reset input so the same file can be re-imported
    e.target.value = '';
  };

  const handleExport = async () => {
    try {
      const fileName = currentFileName || 'SwayProject.swayproj.json';
      await exportSwayProject(project, fileName);
      markSaved();
    } catch (error) {
      console.error('Failed to export project:', error);
      alert(`Failed to export project: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  };

  const handleNew = () => {
    if (hasUnsavedChanges) {
      const confirmed = confirm('You have unsaved changes. Are you sure you want to create a new project?');
      if (!confirmed) return;
    }
    resetProject();
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-900">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-4 py-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-gradient-to-br from-primary-500 to-accent rounded-lg flex items-center justify-center">
              <Zap className="w-5 h-5 text-white" />
            </div>
            <h1 className="text-xl font-bold text-gray-100">SwayAI</h1>
            <span className="text-sm text-gray-500">Sway Configuration Tool</span>
          </div>

          {/* File operations */}
          <div className="flex items-center gap-2">
            <button
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-200 transition-colors"
              onClick={handleNew}
              title="New Project"
            >
              <RotateCcw className="w-4 h-4" />
              New
            </button>

            <button
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-200 transition-colors"
              onClick={handleImport}
              title="Import .swayproj.json"
            >
              <Upload className="w-4 h-4" />
              Import
            </button>

            <button
              className="flex items-center gap-2 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 rounded text-sm text-white transition-colors"
              onClick={handleExport}
              title="Export .swayproj.json"
            >
              <Download className="w-4 h-4" />
              Export
            </button>

            <div className="w-px h-6 bg-gray-600 mx-1" />

            <button
              className="flex items-center gap-2 px-3 py-1.5 bg-accent hover:bg-accent-light rounded text-sm text-white transition-colors"
              onClick={() => setIsLibraryOpen(true)}
              title="Device Library"
            >
              <Library className="w-4 h-4" />
              Devices
            </button>

            <button
              className="flex items-center gap-2 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-200 transition-colors"
              onClick={() => setIsConfigOpen(true)}
              title="Configuration"
            >
              <Settings className="w-4 h-4" />
              Config
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,.swayproj.json"
              className="hidden"
              onChange={handleFileChange}
            />
          </div>

          {/* File info */}
          <div className="flex items-center gap-3">
            {currentFileName && (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <FileText className="w-4 h-4" />
                <span>{currentFileName}</span>
                {hasUnsavedChanges && <span className="text-yellow-500">*</span>}
              </div>
            )}
            <span className="text-sm text-gray-500">v0.1.0</span>
          </div>
        </div>
      </header>

      {/* Main content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left sidebar - Layout picker */}
        <aside className="w-64 border-r border-gray-700 flex-shrink-0 overflow-y-auto p-3">
          <LayoutPicker className="h-full" />
        </aside>

        {/* Main content area - Region grid */}
        <main className="flex-1 overflow-y-auto p-4">
          <RegionGrid className="h-full" />
        </main>

        {/* Right panel - Region settings */}
        <aside className="w-80 border-l border-gray-700 flex-shrink-0 overflow-y-auto p-3">
          <RegionSettings className="h-full" />
        </aside>
      </div>

      {/* Bottom bar - Bank/Preset selector */}
      <BankPresetSelector />

      {/* Device Library Modal */}
      <DeviceLibraryModal
        isOpen={isLibraryOpen}
        onClose={() => setIsLibraryOpen(false)}
        onSelectParameter={handleParameterSelect}
      />

      {/* Config Modal */}
      <ConfigModal
        isOpen={isConfigOpen}
        onClose={() => setIsConfigOpen(false)}
      />
    </div>
  );
}

export default App;
