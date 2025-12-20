/**
 * Control Editor Component
 *
 * Panel for editing a selected control's MIDI configuration.
 * Allows setting channel, CC/note number, range, and other parameters.
 */

import { useState, useEffect } from 'react';
import { Save, X, Crosshair } from 'lucide-react';
import clsx from 'clsx';
import type { DeviceControl, MidiMessageSpec, MidiMessageKind } from '../../domain/types';
import { useDeviceStore, useSelectedControl, useSelectedDevice } from '../../stores/deviceStore';
import { Button } from '../common/Button';

interface ControlEditorProps {
  className?: string;
}

export function ControlEditor({ className }: ControlEditorProps) {
  const selectedControl = useSelectedControl();
  const selectedDevice = useSelectedDevice();
  const { updateDevice, selectControl, setMidiLearnTarget, midiLearnTarget } = useDeviceStore();

  // Local edit state
  const [editState, setEditState] = useState<{
    name: string;
    kind: MidiMessageKind;
    channel: number;
    number: number;
    min: number;
    max: number;
  } | null>(null);

  // Initialize edit state when control changes
  useEffect(() => {
    if (selectedControl) {
      const midiSpec = selectedControl.midiOutput?.[0];
      setEditState({
        name: selectedControl.name,
        kind: midiSpec?.kind || 'cc',
        channel: midiSpec?.channel || 1,
        number: midiSpec?.number || 0,
        min: midiSpec?.min || 0,
        max: midiSpec?.max || 127,
      });
    } else {
      setEditState(null);
    }
  }, [selectedControl]);

  if (!selectedControl || !editState) {
    return (
      <div className={clsx('bg-gray-800 rounded-lg p-4', className)}>
        <p className="text-gray-400 text-center">Select a control to edit</p>
      </div>
    );
  }

  const handleSave = () => {
    if (!selectedDevice || !selectedControl) return;

    const updatedMidiSpec: MidiMessageSpec = {
      kind: editState.kind,
      channel: editState.channel,
      number: editState.number,
      min: editState.min,
      max: editState.max,
    };

    const updatedControls = selectedDevice.controls.map((c) =>
      c.id === selectedControl.id
        ? {
            ...c,
            name: editState.name,
            midiOutput: [updatedMidiSpec],
          }
        : c
    );

    updateDevice(selectedDevice.id, { controls: updatedControls });
  };

  const handleStartLearn = () => {
    setMidiLearnTarget(selectedControl.id);
  };

  return (
    <div className={clsx('bg-gray-800 rounded-lg', className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <h3 className="font-medium text-gray-100">Edit Control</h3>
        <button
          className="text-gray-400 hover:text-gray-200"
          onClick={() => selectControl(null)}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {/* Form */}
      <div className="p-4 space-y-4">
        {/* Control Name */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">
            Name
          </label>
          <input
            type="text"
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={editState.name}
            onChange={(e) => setEditState({ ...editState, name: e.target.value })}
          />
        </div>

        {/* MIDI Type */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">
            MIDI Type
          </label>
          <select
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={editState.kind}
            onChange={(e) =>
              setEditState({ ...editState, kind: e.target.value as MidiMessageKind })
            }
          >
            <option value="cc">Control Change (CC)</option>
            <option value="note">Note</option>
            <option value="pitchbend">Pitch Bend</option>
            <option value="program">Program Change</option>
            <option value="aftertouch">Aftertouch</option>
            <option value="nrpn">NRPN</option>
          </select>
        </div>

        {/* MIDI Channel */}
        <div>
          <label className="block text-sm font-medium text-gray-400 mb-1">
            Channel
          </label>
          <input
            type="number"
            min={1}
            max={16}
            className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={editState.channel}
            onChange={(e) =>
              setEditState({ ...editState, channel: parseInt(e.target.value) || 1 })
            }
          />
        </div>

        {/* CC/Note Number */}
        {editState.kind !== 'pitchbend' && editState.kind !== 'aftertouch' && (
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">
              {editState.kind === 'cc' ? 'CC Number' : editState.kind === 'note' ? 'Note Number' : 'Number'}
            </label>
            <input
              type="number"
              min={0}
              max={127}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={editState.number}
              onChange={(e) =>
                setEditState({ ...editState, number: parseInt(e.target.value) || 0 })
              }
            />
          </div>
        )}

        {/* Value Range */}
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">
              Min Value
            </label>
            <input
              type="number"
              min={0}
              max={127}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={editState.min}
              onChange={(e) =>
                setEditState({ ...editState, min: parseInt(e.target.value) || 0 })
              }
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1">
              Max Value
            </label>
            <input
              type="number"
              min={0}
              max={127}
              className="w-full bg-gray-700 border border-gray-600 rounded-lg px-3 py-2 text-gray-100 focus:outline-none focus:ring-2 focus:ring-primary-500"
              value={editState.max}
              onChange={(e) =>
                setEditState({ ...editState, max: parseInt(e.target.value) || 127 })
              }
            />
          </div>
        </div>

        {/* Control Info */}
        <div className="p-3 bg-gray-900 rounded-lg">
          <div className="text-xs text-gray-500 space-y-1">
            <p>
              <span className="text-gray-400">Type:</span> {selectedControl.type}
            </p>
            {selectedControl.role && (
              <p>
                <span className="text-gray-400">Role:</span> {selectedControl.role}
              </p>
            )}
            {selectedControl.bipolar && (
              <p className="text-accent">Bipolar control</p>
            )}
            {selectedControl.momentary && (
              <p className="text-accent">Momentary</p>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="p-4 border-t border-gray-700 flex gap-2">
        <Button
          variant={midiLearnTarget === selectedControl.id ? 'danger' : 'secondary'}
          size="sm"
          onClick={handleStartLearn}
          className="flex-1"
        >
          <Crosshair className="w-4 h-4 mr-1" />
          {midiLearnTarget === selectedControl.id ? 'Learning...' : 'Learn'}
        </Button>
        <Button variant="primary" size="sm" onClick={handleSave} className="flex-1">
          <Save className="w-4 h-4 mr-1" />
          Save
        </Button>
      </div>
    </div>
  );
}
