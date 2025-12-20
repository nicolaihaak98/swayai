/**
 * MIDI Device Picker Component
 *
 * Allows users to select Web MIDI input and output ports.
 * Shows connection status and provides refresh functionality.
 */

import { useEffect } from 'react';
import { Usb, RefreshCw, AlertCircle, Check } from 'lucide-react';
import { useWebMidi } from '../../hooks/useWebMidi';
import { Button } from '../common/Button';
import clsx from 'clsx';

export function MidiDevicePicker() {
  const {
    isSupported,
    isConnected,
    error,
    inputs,
    outputs,
    selectedInputId,
    selectedOutputId,
    requestAccess,
    selectInput,
    selectOutput,
  } = useWebMidi();

  // Request access on mount
  useEffect(() => {
    if (isSupported && !isConnected) {
      requestAccess();
    }
  }, [isSupported, isConnected, requestAccess]);

  if (!isSupported) {
    return (
      <div className="bg-red-900/30 border border-red-700 rounded-lg p-4">
        <div className="flex items-center gap-2 text-red-400">
          <AlertCircle className="w-5 h-5" />
          <span className="font-medium">Web MIDI Not Supported</span>
        </div>
        <p className="mt-2 text-sm text-gray-400">
          Your browser does not support the Web MIDI API. Please use Chrome, Edge, or Opera.
        </p>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-lg p-4">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Usb className="w-5 h-5 text-primary-400" />
          <h3 className="font-medium text-gray-100">MIDI Devices</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => requestAccess()}
          title="Refresh MIDI devices"
        >
          <RefreshCw className="w-4 h-4" />
        </Button>
      </div>

      {error && (
        <div className="mb-4 p-3 bg-red-900/30 border border-red-700 rounded text-sm text-red-400">
          {error}
        </div>
      )}

      <div className="space-y-4">
        {/* Input Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">
            MIDI Input
          </label>
          <select
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={selectedInputId || ''}
            onChange={(e) => selectInput(e.target.value || null)}
          >
            <option value="">-- Select Input --</option>
            {inputs.map((input) => (
              <option key={input.id} value={input.id}>
                {input.name} ({input.manufacturer})
              </option>
            ))}
          </select>
          {inputs.length === 0 && isConnected && (
            <p className="mt-1 text-sm text-gray-500">No MIDI inputs detected</p>
          )}
        </div>

        {/* Output Selection */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-2">
            MIDI Output
          </label>
          <select
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={selectedOutputId || ''}
            onChange={(e) => selectOutput(e.target.value || null)}
          >
            <option value="">-- Select Output --</option>
            {outputs.map((output) => (
              <option key={output.id} value={output.id}>
                {output.name} ({output.manufacturer})
              </option>
            ))}
          </select>
          {outputs.length === 0 && isConnected && (
            <p className="mt-1 text-sm text-gray-500">No MIDI outputs detected</p>
          )}
        </div>

        {/* Connection Status */}
        <div className="flex items-center gap-2 pt-2">
          <div
            className={clsx(
              'w-2 h-2 rounded-full',
              isConnected && selectedInputId ? 'bg-green-500' : 'bg-gray-500'
            )}
          />
          <span className="text-sm text-gray-400">
            {isConnected && selectedInputId
              ? 'Connected'
              : isConnected
              ? 'Select a device'
              : 'Not connected'}
          </span>
        </div>
      </div>
    </div>
  );
}
