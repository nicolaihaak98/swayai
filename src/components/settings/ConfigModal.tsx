import { useState } from 'react';
import { X, Eye, EyeOff, Sparkles, Save, Trash2, ExternalLink } from 'lucide-react';
import { useSettingsStore } from '../../stores/settingsStore';

interface ConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function ConfigModal({ isOpen, onClose }: ConfigModalProps) {
  const { settings, setGeminiApiKey, setAutoBackup, clearAllSettings } = useSettingsStore();
  const [showApiKey, setShowApiKey] = useState(false);
  const [tempApiKey, setTempApiKey] = useState(settings.geminiApiKey);
  const [saved, setSaved] = useState(false);

  if (!isOpen) return null;

  const handleSaveApiKey = () => {
    setGeminiApiKey(tempApiKey);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  const handleClearApiKey = () => {
    setTempApiKey('');
    setGeminiApiKey('');
  };

  const maskApiKey = (key: string) => {
    if (key.length <= 8) return '•'.repeat(key.length);
    return key.slice(0, 4) + '•'.repeat(key.length - 8) + key.slice(-4);
  };

  return (
    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
      <div className="bg-gray-800 rounded-xl w-full max-w-lg shadow-2xl border border-gray-700">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">Configuration</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            <X className="w-5 h-5 text-gray-400" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-6">
          {/* Gemini API Key Section */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-400" />
              <h3 className="text-lg font-medium text-white">AI Features</h3>
            </div>
            <p className="text-sm text-gray-400">
              Add your Gemini API key to enable AI-powered features like automatic device overviews and parameter descriptions.
            </p>

            <div className="space-y-2">
              <label className="block text-sm font-medium text-gray-300">
                Gemini API Key
              </label>
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={showApiKey ? tempApiKey : (tempApiKey ? maskApiKey(tempApiKey) : '')}
                    onChange={(e) => setTempApiKey(e.target.value)}
                    onFocus={() => setShowApiKey(true)}
                    placeholder="Enter your Gemini API key..."
                    className="w-full px-3 py-2 pr-10 bg-gray-900 border border-gray-600 rounded-lg text-white placeholder-gray-500 focus:border-purple-500 focus:ring-1 focus:ring-purple-500 font-mono text-sm"
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-1 hover:bg-gray-700 rounded"
                  >
                    {showApiKey ? (
                      <EyeOff className="w-4 h-4 text-gray-400" />
                    ) : (
                      <Eye className="w-4 h-4 text-gray-400" />
                    )}
                  </button>
                </div>
                <button
                  onClick={handleSaveApiKey}
                  disabled={tempApiKey === settings.geminiApiKey}
                  className={`px-3 py-2 rounded-lg flex items-center gap-1 transition-colors ${
                    saved
                      ? 'bg-green-600 text-white'
                      : tempApiKey === settings.geminiApiKey
                      ? 'bg-gray-700 text-gray-500 cursor-not-allowed'
                      : 'bg-purple-600 hover:bg-purple-700 text-white'
                  }`}
                >
                  <Save className="w-4 h-4" />
                  {saved ? 'Saved!' : 'Save'}
                </button>
                {tempApiKey && (
                  <button
                    onClick={handleClearApiKey}
                    className="px-3 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>
              <a
                href="https://aistudio.google.com/app/apikey"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-purple-400 hover:text-purple-300"
              >
                Get a free API key from Google AI Studio
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            {/* AI Feature Status */}
            <div className="mt-4 p-3 rounded-lg bg-gray-900/50 border border-gray-700">
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${settings.geminiApiKey ? 'bg-green-500' : 'bg-gray-500'}`} />
                <span className="text-sm text-gray-300">
                  {settings.geminiApiKey ? 'AI features enabled' : 'AI features disabled'}
                </span>
              </div>
              {settings.geminiApiKey && (
                <p className="mt-2 text-xs text-gray-500">
                  When you add a device, SwayAI will automatically generate an overview and enrich parameter descriptions.
                </p>
              )}
            </div>
          </div>

          {/* Data & Storage Section */}
          <div className="space-y-3 pt-4 border-t border-gray-700">
            <h3 className="text-lg font-medium text-white">Data & Storage</h3>

            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-300">Auto-backup to localStorage</p>
                <p className="text-xs text-gray-500">Creates a backup of your device library periodically</p>
              </div>
              <button
                onClick={() => setAutoBackup(!settings.autoBackup)}
                className={`relative w-11 h-6 rounded-full transition-colors ${
                  settings.autoBackup ? 'bg-purple-600' : 'bg-gray-600'
                }`}
              >
                <div
                  className={`absolute top-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                    settings.autoBackup ? 'translate-x-5' : 'translate-x-0.5'
                  }`}
                />
              </button>
            </div>
          </div>

          {/* About Section */}
          <div className="space-y-2 pt-4 border-t border-gray-700">
            <h3 className="text-lg font-medium text-white">About</h3>
            <div className="text-sm text-gray-400 space-y-1">
              <p><span className="text-gray-300">SwayAI</span> v1.0.0</p>
              <p>A community configuration tool for the Audima Labs Sway motion controller.</p>
              <a
                href="https://github.com/dmarx/SwayAI"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-purple-400 hover:text-purple-300"
              >
                View on GitHub
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end p-4 border-t border-gray-700">
          <button
            onClick={onClose}
            className="px-4 py-2 bg-gray-700 hover:bg-gray-600 text-white rounded-lg transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
