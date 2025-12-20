/**
 * Sway Control Component
 *
 * Renders a single control (pad, knob, axis, button) from the Sway layout.
 * Highlights on MIDI activity and supports MIDI learn mode.
 */

import { useState, useEffect } from 'react';
import clsx from 'clsx';
import type { DeviceControl, MidiMessage } from '../../domain/types';
import { useDeviceStore } from '../../stores/deviceStore';

interface SwayControlProps {
  control: DeviceControl;
  value?: number;
  isSelected?: boolean;
  isLearning?: boolean;
  onClick?: () => void;
  onLearnComplete?: (message: MidiMessage) => void;
}

export function SwayControl({
  control,
  value = 0,
  isSelected = false,
  isLearning = false,
  onClick,
}: SwayControlProps) {
  const [isActive, setIsActive] = useState(false);
  const liveValue = useDeviceStore((state) => state.liveControlValues[control.id]);
  const displayValue = liveValue ?? value;

  // Flash effect when value changes
  useEffect(() => {
    if (liveValue !== undefined) {
      setIsActive(true);
      const timer = setTimeout(() => setIsActive(false), 150);
      return () => clearTimeout(timer);
    }
  }, [liveValue]);

  const layout = control.layout || { x: 0, y: 0, width: 50, height: 50 };

  // Render based on control type
  const renderControlVisual = () => {
    switch (control.type) {
      case 'pad':
        return (
          <div
            className={clsx(
              'w-full h-full rounded-lg transition-all duration-75',
              'bg-gradient-to-br from-gray-600 to-gray-700',
              'border border-gray-500',
              displayValue > 0 && 'from-primary-500 to-primary-600 border-primary-400',
              isActive && 'scale-95'
            )}
            style={{
              boxShadow: displayValue > 0
                ? `0 0 ${displayValue / 10}px rgba(56, 189, 248, 0.5)`
                : 'none',
            }}
          />
        );

      case 'knob':
      case 'encoder':
        const rotation = (displayValue / 127) * 270 - 135; // -135 to +135 degrees
        return (
          <div className="w-full h-full flex items-center justify-center">
            <div
              className={clsx(
                'w-10 h-10 rounded-full',
                'bg-gradient-to-br from-gray-500 to-gray-700',
                'border-2 border-gray-400',
                'relative'
              )}
            >
              {/* Knob indicator */}
              <div
                className="absolute w-1 h-3 bg-white rounded-full left-1/2 top-1"
                style={{
                  transform: `translateX(-50%) rotate(${rotation}deg)`,
                  transformOrigin: 'bottom center',
                }}
              />
              {/* Value arc */}
              <svg className="absolute inset-0 w-full h-full -rotate-135">
                <circle
                  cx="20"
                  cy="20"
                  r="18"
                  fill="none"
                  stroke="rgba(56, 189, 248, 0.3)"
                  strokeWidth="3"
                  strokeDasharray={`${(displayValue / 127) * 85} 113`}
                />
              </svg>
            </div>
          </div>
        );

      case 'axis':
        const normalizedValue = control.bipolar
          ? ((displayValue - 64) / 64) * 100
          : (displayValue / 127) * 100;
        return (
          <div className="w-full h-full flex items-center justify-center px-2">
            <div className="w-full h-3 bg-gray-700 rounded-full overflow-hidden relative">
              {control.bipolar ? (
                // Bipolar: center-out indicator
                <div
                  className="absolute top-0 h-full bg-primary-500 transition-all"
                  style={{
                    left: normalizedValue >= 0 ? '50%' : `${50 + normalizedValue / 2}%`,
                    width: `${Math.abs(normalizedValue) / 2}%`,
                  }}
                />
              ) : (
                // Unipolar: left-to-right fill
                <div
                  className="h-full bg-primary-500 transition-all"
                  style={{ width: `${normalizedValue}%` }}
                />
              )}
              {control.bipolar && (
                <div className="absolute left-1/2 top-0 w-0.5 h-full bg-gray-500" />
              )}
            </div>
          </div>
        );

      case 'button':
        return (
          <div
            className={clsx(
              'w-full h-full rounded transition-all duration-75',
              'bg-gradient-to-br from-gray-600 to-gray-700',
              'border border-gray-500',
              displayValue > 0 && 'from-accent to-accent-dark border-accent-light',
              isActive && 'scale-95'
            )}
          />
        );

      case 'fader':
        return (
          <div className="w-full h-full flex items-center justify-center">
            <div className="w-3 h-full bg-gray-700 rounded relative">
              <div
                className="absolute bottom-0 w-full bg-primary-500 rounded-b transition-all"
                style={{ height: `${(displayValue / 127) * 100}%` }}
              />
              <div
                className="absolute w-5 h-2 bg-gray-300 rounded left-1/2 -translate-x-1/2"
                style={{ bottom: `calc(${(displayValue / 127) * 100}% - 4px)` }}
              />
            </div>
          </div>
        );

      default:
        return (
          <div className="w-full h-full bg-gray-700 rounded flex items-center justify-center text-xs text-gray-400">
            {control.type}
          </div>
        );
    }
  };

  // Get MIDI info for tooltip
  const midiInfo = control.midiOutput?.[0];
  const midiLabel = midiInfo
    ? `${midiInfo.kind.toUpperCase()} ${midiInfo.number ?? ''} Ch${midiInfo.channel}`
    : 'Not assigned';

  return (
    <div
      className={clsx(
        'absolute cursor-pointer transition-all',
        isSelected && 'ring-2 ring-accent ring-offset-2 ring-offset-gray-900',
        isLearning && 'midi-learn-active'
      )}
      style={{
        left: layout.x,
        top: layout.y,
        width: layout.width,
        height: layout.height,
      }}
      onClick={onClick}
      title={`${control.name}\n${midiLabel}`}
    >
      {renderControlVisual()}

      {/* Control name */}
      <div className="absolute -bottom-5 left-0 right-0 text-center text-xs text-gray-400 truncate">
        {control.name}
      </div>

      {/* Active pulse effect */}
      {isActive && (
        <div className="absolute inset-0 rounded-lg animate-pulse-midi bg-primary-400/30 pointer-events-none" />
      )}
    </div>
  );
}
