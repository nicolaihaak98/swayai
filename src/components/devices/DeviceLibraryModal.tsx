/**
 * Device Library Modal
 *
 * Main interface for browsing, importing, and managing MIDI devices.
 */

import { useState, useMemo, useRef } from 'react';
import {
  X,
  Search,
  Plus,
  Download,
  Upload,
  Trash2,
  Copy,
  ChevronRight,
  Sparkles,
  FolderOpen,
  Wand2,
  Loader2,
} from 'lucide-react';
import clsx from 'clsx';
import { useDeviceLibrary, useDeviceParameters } from '../../hooks/useDeviceLibrary';
import type { LibraryDevice, MidiParameter } from '../../domain/device-library-types';
import {
  generateExtractionPrompt,
  parseExtractedJson,
  copyPromptToClipboard,
} from '../../services/deviceExtraction';
import { isAIAvailable } from '../../services/geminiService';

// ============================================================================
// Modal Props
// ============================================================================

interface DeviceLibraryModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectParameter?: (parameter: MidiParameter) => void;
}

// ============================================================================
// View Modes
// ============================================================================

type ViewMode = 'browse' | 'device' | 'import' | 'ai-extract';

// ============================================================================
// Component
// ============================================================================

export function DeviceLibraryModal({
  isOpen,
  onClose,
  onSelectParameter,
}: DeviceLibraryModalProps) {
  const [viewMode, setViewMode] = useState<ViewMode>('browse');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDevice, setSelectedDevice] = useState<LibraryDevice | null>(null);
  const [parameterFilter, setParameterFilter] = useState<string>('');

  const library = useDeviceLibrary();
  const { parameters: deviceParameters } = useDeviceParameters(selectedDevice?.id ?? null);

  // Filter devices based on search
  const filteredDevices = useMemo(() => {
    if (!library.devices) return [];
    if (!searchQuery.trim()) return library.devices;

    const query = searchQuery.toLowerCase();
    return library.devices.filter(device =>
      device.name.toLowerCase().includes(query) ||
      device.manufacturer.toLowerCase().includes(query) ||
      device.tags.some(tag => tag.toLowerCase().includes(query))
    );
  }, [library.devices, searchQuery]);

  // Filter parameters
  const filteredParameters = useMemo(() => {
    if (!parameterFilter.trim()) return deviceParameters;
    const query = parameterFilter.toLowerCase();
    return deviceParameters.filter(p =>
      p.name.toLowerCase().includes(query) ||
      p.category?.toLowerCase().includes(query)
    );
  }, [deviceParameters, parameterFilter]);

  // Group devices by type
  const groupedDevices = useMemo(() => {
    const groups: Record<string, LibraryDevice[]> = {};
    filteredDevices.forEach(device => {
      const type = device.deviceType || 'other';
      if (!groups[type]) groups[type] = [];
      groups[type].push(device);
    });
    return groups;
  }, [filteredDevices]);

  const handleDeviceClick = (device: LibraryDevice) => {
    setSelectedDevice(device);
    setViewMode('device');
  };

  const handleBackToBrowse = () => {
    setSelectedDevice(null);
    setViewMode('browse');
    setParameterFilter('');
  };

  const handleDeleteDevice = async () => {
    if (!selectedDevice?.id) return;
    if (!confirm(`Delete "${selectedDevice.name}" and all its parameters?`)) return;

    await library.deleteDevice(selectedDevice.id);
    handleBackToBrowse();
  };

  const handleExportDevice = async () => {
    if (!selectedDevice?.id) return;
    await library.downloadDeviceAsJson(selectedDevice.id);
  };

  const handleParameterClick = (param: MidiParameter) => {
    if (onSelectParameter) {
      onSelectParameter(param);
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-gray-800 rounded-lg shadow-xl w-[900px] max-w-[95vw] h-[700px] max-h-[90vh] flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <div className="flex items-center gap-3">
            <h2 className="text-lg font-semibold text-gray-100">Device Library</h2>
            <span className="text-sm text-gray-400">
              {library.devices?.length || 0} devices
            </span>
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'browse' && (
              <>
                <button
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-200"
                  onClick={() => setViewMode('import')}
                >
                  <Upload className="w-4 h-4" />
                  Import
                </button>
                <button
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-primary-600 hover:bg-primary-500 rounded text-sm text-white"
                  onClick={() => setViewMode('ai-extract')}
                >
                  <Sparkles className="w-4 h-4" />
                  AI Extract
                </button>
              </>
            )}
            <button
              className="p-1.5 text-gray-400 hover:text-gray-200"
              onClick={onClose}
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-hidden">
          {viewMode === 'browse' && (
            <BrowseView
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              groupedDevices={groupedDevices}
              onDeviceClick={handleDeviceClick}
              onExportLibrary={() => library.downloadLibraryAsJson()}
            />
          )}

          {viewMode === 'device' && selectedDevice && (
            <DeviceView
              device={selectedDevice}
              parameters={filteredParameters}
              parameterFilter={parameterFilter}
              onParameterFilterChange={setParameterFilter}
              onBack={handleBackToBrowse}
              onDelete={handleDeleteDevice}
              onExport={handleExportDevice}
              onParameterClick={handleParameterClick}
              onGenerateOverview={() => library.generateOverviewForDevice(selectedDevice.id!)}
              canSelect={!!onSelectParameter}
            />
          )}

          {viewMode === 'import' && (
            <ImportView
              onBack={() => setViewMode('browse')}
              onImport={async (file) => {
                const result = await library.importFromFile(file);
                if (result.success) {
                  setViewMode('browse');
                }
                return result;
              }}
            />
          )}

          {viewMode === 'ai-extract' && (
            <AIExtractView
              onBack={() => setViewMode('browse')}
              onImport={async (template) => {
                const result = await library.importDeviceWithAI(template);
                setViewMode('browse');
                return result;
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}

// ============================================================================
// Browse View
// ============================================================================

interface BrowseViewProps {
  searchQuery: string;
  onSearchChange: (query: string) => void;
  groupedDevices: Record<string, LibraryDevice[]>;
  onDeviceClick: (device: LibraryDevice) => void;
  onExportLibrary: () => void;
}

function BrowseView({
  searchQuery,
  onSearchChange,
  groupedDevices,
  onDeviceClick,
  onExportLibrary,
}: BrowseViewProps) {
  const typeLabels: Record<string, string> = {
    synth: 'Synthesizers',
    plugin: 'Plugins',
    daw: 'DAW Controls',
    fx: 'Effects',
    drum_machine: 'Drum Machines',
    sampler: 'Samplers',
    other: 'Other',
  };

  return (
    <div className="h-full flex flex-col">
      {/* Search */}
      <div className="p-4 border-b border-gray-700">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Search devices..."
            className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
          />
        </div>
      </div>

      {/* Device list */}
      <div className="flex-1 overflow-y-auto p-4">
        {Object.keys(groupedDevices).length === 0 ? (
          <div className="text-center py-12 text-gray-400">
            <FolderOpen className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No devices in library</p>
            <p className="text-sm mt-1">Import devices or use AI Extract to add them</p>
          </div>
        ) : (
          Object.entries(groupedDevices).map(([type, devices]) => (
            <div key={type} className="mb-6">
              <h3 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-2">
                {typeLabels[type] || type}
              </h3>
              <div className="grid grid-cols-2 gap-2">
                {devices.map(device => (
                  <button
                    key={device.id}
                    className="flex items-center gap-3 p-3 bg-gray-700 hover:bg-gray-600 rounded-lg text-left transition-colors"
                    onClick={() => onDeviceClick(device)}
                  >
                    <div className="flex-1 min-w-0">
                      <div className="font-medium text-gray-100 truncate">
                        {device.name}
                      </div>
                      <div className="text-sm text-gray-400 truncate">
                        {device.manufacturer}
                      </div>
                    </div>
                    <ChevronRight className="w-4 h-4 text-gray-500 flex-shrink-0" />
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer */}
      <div className="p-4 border-t border-gray-700 flex justify-end">
        <button
          className="flex items-center gap-1.5 px-3 py-1.5 text-sm text-gray-400 hover:text-gray-200"
          onClick={onExportLibrary}
        >
          <Download className="w-4 h-4" />
          Export Library
        </button>
      </div>
    </div>
  );
}

// ============================================================================
// Device View (shows parameters)
// ============================================================================

interface DeviceViewProps {
  device: LibraryDevice;
  parameters: MidiParameter[];
  parameterFilter: string;
  onParameterFilterChange: (filter: string) => void;
  onBack: () => void;
  onDelete: () => void;
  onExport: () => void;
  onParameterClick: (param: MidiParameter) => void;
  onGenerateOverview: () => Promise<boolean>;
  canSelect: boolean;
}

function DeviceView({
  device,
  parameters,
  parameterFilter,
  onParameterFilterChange,
  onBack,
  onDelete,
  onExport,
  onParameterClick,
  onGenerateOverview,
  canSelect,
}: DeviceViewProps) {
  const [isGeneratingOverview, setIsGeneratingOverview] = useState(false);
  const aiAvailable = isAIAvailable();

  const handleGenerateOverview = async () => {
    setIsGeneratingOverview(true);
    try {
      await onGenerateOverview();
    } finally {
      setIsGeneratingOverview(false);
    }
  };

  // Group parameters by category
  const groupedParams = useMemo(() => {
    const groups: Record<string, MidiParameter[]> = {};
    parameters.forEach(param => {
      const cat = param.category || 'Other';
      if (!groups[cat]) groups[cat] = [];
      groups[cat].push(param);
    });
    return groups;
  }, [parameters]);

  return (
    <div className="h-full flex flex-col">
      {/* Device header */}
      <div className="p-4 border-b border-gray-700">
        <div className="flex items-start justify-between">
          <div>
            <button
              className="text-sm text-gray-400 hover:text-gray-200 mb-1"
              onClick={onBack}
            >
              &larr; Back to Library
            </button>
            <h3 className="text-xl font-semibold text-gray-100">{device.name}</h3>
            <div className="text-sm text-gray-400">{device.manufacturer}</div>
            {device.description && (
              <div className="text-sm text-gray-500 mt-1">{device.description}</div>
            )}
            <div className="flex gap-1.5 mt-2">
              {device.tags.map(tag => (
                <span
                  key={tag}
                  className="px-2 py-0.5 bg-gray-700 rounded text-xs text-gray-300"
                >
                  {tag}
                </span>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2">
            {aiAvailable && !device.description && (
              <button
                className="flex items-center gap-1.5 px-2 py-1.5 bg-purple-600 hover:bg-purple-500 rounded text-xs text-white disabled:opacity-50"
                onClick={handleGenerateOverview}
                disabled={isGeneratingOverview}
                title="Generate AI overview"
              >
                {isGeneratingOverview ? (
                  <Loader2 className="w-3 h-3 animate-spin" />
                ) : (
                  <Wand2 className="w-3 h-3" />
                )}
                {isGeneratingOverview ? 'Generating...' : 'AI Overview'}
              </button>
            )}
            <button
              className="p-2 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded"
              onClick={onExport}
              title="Export device"
            >
              <Download className="w-4 h-4" />
            </button>
            <button
              className="p-2 text-red-400 hover:text-red-300 hover:bg-gray-700 rounded"
              onClick={onDelete}
              title="Delete device"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Parameter search */}
        <div className="relative mt-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
          <input
            type="text"
            placeholder="Filter parameters..."
            className="w-full pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded text-gray-100 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={parameterFilter}
            onChange={(e) => onParameterFilterChange(e.target.value)}
          />
        </div>
      </div>

      {/* Parameters */}
      <div className="flex-1 overflow-y-auto p-4">
        {canSelect && (
          <div className="mb-4 p-3 bg-primary-900/30 border border-primary-700 rounded text-sm text-primary-300">
            Click a parameter to assign it to the selected Sway region
          </div>
        )}

        {parameters.length === 0 ? (
          <div className="text-center py-8 text-gray-400">
            No parameters defined for this device
          </div>
        ) : (
          Object.entries(groupedParams).map(([category, params]) => (
            <div key={category} className="mb-6">
              <h4 className="text-sm font-medium text-gray-400 uppercase tracking-wider mb-2">
                {category}
              </h4>
              <div className="space-y-1">
                {params.map(param => (
                  <button
                    key={param.id}
                    className={clsx(
                      'w-full flex items-center justify-between p-2 rounded text-left transition-colors',
                      canSelect
                        ? 'hover:bg-primary-600/20 cursor-pointer'
                        : 'hover:bg-gray-700'
                    )}
                    onClick={() => onParameterClick(param)}
                    disabled={!canSelect}
                  >
                    <div className="flex items-center gap-3">
                      <span className="w-16 text-xs font-mono text-gray-500">
                        {param.type} {param.number}
                      </span>
                      <span className="text-gray-200">{param.name}</span>
                      {param.recommended && (
                        <span className="px-1.5 py-0.5 bg-yellow-600/30 text-yellow-400 text-xs rounded">
                          Rec
                        </span>
                      )}
                    </div>
                    <span className="text-xs text-gray-500">
                      Ch {param.channel} | {param.min}-{param.max}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// ============================================================================
// Import View (file upload)
// ============================================================================

interface ImportViewProps {
  onBack: () => void;
  onImport: (file: File) => Promise<{ success: boolean; error?: string }>;
}

function ImportView({ onBack, onImport }: ImportViewProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setError(null);

    const result = await onImport(file);
    if (!result.success) {
      setError(result.error || 'Import failed');
    }

    setIsImporting(false);
    e.target.value = '';
  };

  return (
    <div className="h-full flex flex-col p-6">
      <button
        className="text-sm text-gray-400 hover:text-gray-200 mb-4 self-start"
        onClick={onBack}
      >
        &larr; Back
      </button>

      <h3 className="text-lg font-semibold text-gray-100 mb-4">Import Device</h3>

      <div
        className="flex-1 flex flex-col items-center justify-center border-2 border-dashed border-gray-600 rounded-lg cursor-pointer hover:border-gray-500 transition-colors"
        onClick={() => fileInputRef.current?.click()}
      >
        <Upload className="w-12 h-12 text-gray-500 mb-4" />
        <p className="text-gray-300 mb-2">Click to upload a device file</p>
        <p className="text-sm text-gray-500">Supports .json device templates</p>

        <input
          ref={fileInputRef}
          type="file"
          accept=".json"
          className="hidden"
          onChange={handleFileChange}
          disabled={isImporting}
        />
      </div>

      {error && (
        <div className="mt-4 p-3 bg-red-900/30 border border-red-700 rounded text-sm text-red-300">
          {error}
        </div>
      )}

      {isImporting && (
        <div className="mt-4 text-center text-gray-400">Importing...</div>
      )}
    </div>
  );
}

// ============================================================================
// AI Extract View
// ============================================================================

interface AIExtractViewProps {
  onBack: () => void;
  onImport: (template: import('../../domain/device-library-types').DeviceTemplate) => Promise<{ deviceId: number; aiOverviewGenerated: boolean }>;
}

function AIExtractView({ onBack, onImport }: AIExtractViewProps) {
  const [step, setStep] = useState<'copy' | 'paste'>('copy');
  const [jsonInput, setJsonInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [warnings, setWarnings] = useState<string[]>([]);
  const [copied, setCopied] = useState(false);

  const handleCopyPrompt = async () => {
    await copyPromptToClipboard();
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleParseJson = async () => {
    setError(null);
    setWarnings([]);

    const result = parseExtractedJson(jsonInput);

    if (!result.success) {
      setError(result.errors.join('\n'));
      setWarnings(result.warnings);
      return;
    }

    setWarnings(result.warnings);

    if (result.template) {
      await onImport(result.template);
    }
  };

  return (
    <div className="h-full flex flex-col p-6">
      <button
        className="text-sm text-gray-400 hover:text-gray-200 mb-4 self-start"
        onClick={onBack}
      >
        &larr; Back
      </button>

      <h3 className="text-lg font-semibold text-gray-100 mb-2">AI Parameter Extraction</h3>
      <p className="text-sm text-gray-400 mb-6">
        Use Claude or Gemini to extract MIDI parameters from device manuals
      </p>

      {step === 'copy' && (
        <div className="flex-1 flex flex-col">
          <div className="flex-1 bg-gray-900 rounded-lg p-4 overflow-auto">
            <h4 className="text-sm font-medium text-gray-300 mb-2">Instructions:</h4>
            <ol className="list-decimal list-inside text-sm text-gray-400 space-y-2">
              <li>Click "Copy Prompt" below to copy the AI extraction prompt</li>
              <li>Open Claude (claude.ai) or Gemini (gemini.google.com)</li>
              <li>Paste the prompt, then paste or type your device's MIDI implementation chart</li>
              <li>Copy the JSON output from the AI</li>
              <li>Click "Next" and paste the JSON here</li>
            </ol>
          </div>

          <div className="flex justify-between mt-4">
            <button
              className={clsx(
                'flex items-center gap-2 px-4 py-2 rounded text-sm transition-colors',
                copied
                  ? 'bg-green-600 text-white'
                  : 'bg-gray-700 hover:bg-gray-600 text-gray-200'
              )}
              onClick={handleCopyPrompt}
            >
              <Copy className="w-4 h-4" />
              {copied ? 'Copied!' : 'Copy Prompt'}
            </button>

            <button
              className="px-4 py-2 bg-primary-600 hover:bg-primary-500 rounded text-sm text-white"
              onClick={() => setStep('paste')}
            >
              Next &rarr;
            </button>
          </div>
        </div>
      )}

      {step === 'paste' && (
        <div className="flex-1 flex flex-col">
          <label className="text-sm font-medium text-gray-300 mb-2">
            Paste the JSON output from the AI:
          </label>
          <textarea
            className="flex-1 bg-gray-900 border border-gray-700 rounded-lg p-4 text-gray-100 font-mono text-sm resize-none focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder='{"device": {...}, "parameters": [...]}'
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
          />

          {error && (
            <div className="mt-3 p-3 bg-red-900/30 border border-red-700 rounded text-sm text-red-300 whitespace-pre-wrap">
              {error}
            </div>
          )}

          {warnings.length > 0 && (
            <div className="mt-3 p-3 bg-yellow-900/30 border border-yellow-700 rounded text-sm text-yellow-300">
              <strong>Warnings:</strong>
              <ul className="list-disc list-inside mt-1">
                {warnings.map((w, i) => (
                  <li key={i}>{w}</li>
                ))}
              </ul>
            </div>
          )}

          <div className="flex justify-between mt-4">
            <button
              className="px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded text-sm text-gray-200"
              onClick={() => {
                setStep('copy');
                setJsonInput('');
                setError(null);
                setWarnings([]);
              }}
            >
              &larr; Back
            </button>

            <button
              className="px-4 py-2 bg-primary-600 hover:bg-primary-500 rounded text-sm text-white disabled:opacity-50"
              onClick={handleParseJson}
              disabled={!jsonInput.trim()}
            >
              Import Device
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
