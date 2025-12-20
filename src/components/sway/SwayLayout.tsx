/**
 * Sway Layout Component
 *
 * Visual representation of the Sway controller with all its controls.
 * Supports selection, MIDI learn, and real-time feedback.
 */

import { useEffect, useMemo } from 'react';
import clsx from 'clsx';
import { Crosshair } from 'lucide-react';
import type { Device, MidiMessage } from '../../domain/types';
import { useDeviceStore, useSelectedDevice } from '../../stores/deviceStore';
import { useWebMidi } from '../../hooks/useWebMidi';
import { SwayControl } from './SwayControl';
import { Button } from '../common/Button';

interface SwayLayoutProps {
  device?: Device;
  className?: string;
}

export function SwayLayout({ device: propDevice, className }: SwayLayoutProps) {
  const storeDevice = useSelectedDevice();
  const device = propDevice || storeDevice;

  const {
    selectedControlId,
    selectControl,
    midiLearnTarget,
    setMidiLearnTarget,
    applyMidiLearn,
    updateLiveControlValue,
    setLastMidiMessage,
  } = useDeviceStore();

  const { messages$, learnState, startLearn, stopLearn } = useWebMidi();

  // Subscribe to MIDI messages for live feedback
  useEffect(() => {
    if (!messages$ || !device) return;

    const subscription = messages$.subscribe((message: MidiMessage) => {
      setLastMidiMessage(message);

      // Find control that matches this message
      for (const control of device.controls) {
        const midiSpec = control.midiOutput?.[0];
        if (!midiSpec) continue;

        const matchesChannel = midiSpec.channel === message.channel;
        const matchesType = midiSpec.kind === message.type;
        const matchesNumber =
          (message.type === 'cc' && midiSpec.number === message.controller) ||
          (message.type === 'note' && midiSpec.number === message.note);

        if (matchesChannel && matchesType && matchesNumber) {
          const value =
            message.type === 'cc'
              ? message.value ?? 0
              : message.type === 'note'
              ? message.velocity ?? 0
              : 0;

          updateLiveControlValue(control.id, value);
          break;
        }
      }

      // Handle MIDI learn
      if (midiLearnTarget && (message.type === 'cc' || message.type === 'note')) {
        applyMidiLearn(midiLearnTarget, message);
        setMidiLearnTarget(null);
      }
    });

    return () => subscription.unsubscribe();
  }, [messages$, device, midiLearnTarget, updateLiveControlValue, setLastMidiMessage, applyMidiLearn, setMidiLearnTarget]);

  // Group controls by layout group
  const controlGroups = useMemo(() => {
    if (!device) return {};

    const groups: Record<string, typeof device.controls> = {};
    for (const control of device.controls) {
      const groupName = control.layout?.group || 'default';
      if (!groups[groupName]) {
        groups[groupName] = [];
      }
      groups[groupName].push(control);
    }
    return groups;
  }, [device]);

  // Calculate bounding box for the layout
  const layoutBounds = useMemo(() => {
    if (!device || device.controls.length === 0) {
      return { width: 500, height: 400 };
    }

    let maxX = 0;
    let maxY = 0;

    for (const control of device.controls) {
      const layout = control.layout || { x: 0, y: 0, width: 50, height: 50 };
      maxX = Math.max(maxX, layout.x + layout.width);
      maxY = Math.max(maxY, layout.y + layout.height);
    }

    return {
      width: maxX + 40, // padding
      height: maxY + 60, // padding + room for labels
    };
  }, [device]);

  if (!device) {
    return (
      <div className={clsx('bg-gray-800 rounded-lg p-8 text-center', className)}>
        <p className="text-gray-400">No device selected</p>
      </div>
    );
  }

  const handleControlClick = (controlId: string) => {
    if (midiLearnTarget === controlId) {
      // Cancel learn if clicking same control
      setMidiLearnTarget(null);
    } else {
      selectControl(controlId);
    }
  };

  const handleStartLearn = () => {
    if (selectedControlId) {
      setMidiLearnTarget(selectedControlId);
    }
  };

  return (
    <div className={clsx('bg-gray-800 rounded-lg', className)}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-gray-700">
        <div>
          <h2 className="text-lg font-medium text-gray-100">{device.name}</h2>
          {device.manufacturer && (
            <p className="text-sm text-gray-400">{device.manufacturer}</p>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedControlId && (
            <Button
              variant={midiLearnTarget ? 'danger' : 'secondary'}
              size="sm"
              onClick={midiLearnTarget ? () => setMidiLearnTarget(null) : handleStartLearn}
            >
              <Crosshair className="w-4 h-4 mr-1" />
              {midiLearnTarget ? 'Cancel Learn' : 'MIDI Learn'}
            </Button>
          )}
        </div>
      </div>

      {/* MIDI Learn indicator */}
      {midiLearnTarget && (
        <div className="bg-accent/20 border-b border-accent/30 px-4 py-2">
          <p className="text-sm text-accent">
            MIDI Learn active: Move a control on your MIDI device to assign it
          </p>
        </div>
      )}

      {/* Control Layout */}
      <div className="p-4 overflow-auto">
        <div
          className="relative bg-gray-900 rounded-lg mx-auto"
          style={{
            width: layoutBounds.width,
            height: layoutBounds.height,
            minWidth: layoutBounds.width,
          }}
        >
          {/* Grid background */}
          <div
            className="absolute inset-0 opacity-10"
            style={{
              backgroundImage: `
                linear-gradient(to right, #374151 1px, transparent 1px),
                linear-gradient(to bottom, #374151 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px',
            }}
          />

          {/* Group labels */}
          {Object.entries(controlGroups).map(([groupName, controls]) => {
            if (groupName === 'default' || controls.length === 0) return null;

            // Find top-left position of group
            const minX = Math.min(...controls.map((c) => c.layout?.x || 0));
            const minY = Math.min(...controls.map((c) => c.layout?.y || 0));

            return (
              <div
                key={groupName}
                className="absolute text-xs text-gray-500 uppercase tracking-wider"
                style={{ left: minX, top: minY - 16 }}
              >
                {groupName}
              </div>
            );
          })}

          {/* Controls */}
          {device.controls.map((control) => (
            <SwayControl
              key={control.id}
              control={control}
              isSelected={selectedControlId === control.id}
              isLearning={midiLearnTarget === control.id}
              onClick={() => handleControlClick(control.id)}
            />
          ))}
        </div>
      </div>

      {/* Control count */}
      <div className="px-4 py-2 border-t border-gray-700 text-sm text-gray-500">
        {device.controls.length} controls
      </div>
    </div>
  );
}
