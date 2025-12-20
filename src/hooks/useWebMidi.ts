/**
 * Web MIDI Hook
 *
 * Provides access to the Web MIDI API with RxJS-based message streaming.
 * Handles device enumeration, connection management, and MIDI learn mode.
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { Subject, Observable, fromEvent, merge } from 'rxjs';
import { map, filter, takeUntil, share } from 'rxjs/operators';
import type { MidiMessage, MidiPort, MidiMessageKind } from '../domain/types';

// ============================================================================
// MIDI Message Parsing
// ============================================================================

function parseMidiMessage(data: Uint8Array, timestamp: number): MidiMessage {
  const statusByte = data[0];
  const rawChannel = statusByte & 0x0f;
  const channel = rawChannel + 1; // Convert to 1-16
  const messageType = statusByte & 0xf0;

  const base: MidiMessage = {
    type: 'unknown',
    channel,
    rawChannel,
    rawBytes: data,
    timestamp,
  };

  switch (messageType) {
    case 0x80: // Note Off
      return {
        ...base,
        type: 'note',
        note: data[1],
        velocity: 0,
      };

    case 0x90: // Note On (velocity 0 = Note Off)
      return {
        ...base,
        type: 'note',
        note: data[1],
        velocity: data[2],
      };

    case 0xa0: // Polyphonic Aftertouch
      return {
        ...base,
        type: 'poly_aftertouch',
        note: data[1],
        pressure: data[2],
      };

    case 0xb0: // Control Change
      return {
        ...base,
        type: 'cc',
        controller: data[1],
        value: data[2],
      };

    case 0xc0: // Program Change
      return {
        ...base,
        type: 'program',
        program: data[1],
      };

    case 0xd0: // Channel Aftertouch
      return {
        ...base,
        type: 'aftertouch',
        pressure: data[1],
      };

    case 0xe0: // Pitch Bend
      // Pitch bend is 14-bit: LSB (data[1]) + MSB (data[2])
      const pitchBend = (data[1] | (data[2] << 7)) - 8192;
      return {
        ...base,
        type: 'pitchbend',
        pitchBend,
      };

    case 0xf0: // System messages
      if (statusByte === 0xf0) {
        return {
          ...base,
          type: 'sysex',
          channel: 0,
          rawChannel: 0,
        };
      }
      return base;

    default:
      return base;
  }
}

// ============================================================================
// MIDI Port Conversion
// ============================================================================

function toMidiPort(port: MIDIInput | MIDIOutput): MidiPort {
  return {
    id: port.id,
    name: port.name || 'Unknown',
    manufacturer: port.manufacturer || 'Unknown',
    state: port.state as 'connected' | 'disconnected',
    type: port.type as 'input' | 'output',
  };
}

// ============================================================================
// MIDI Learn State
// ============================================================================

export interface MidiLearnState {
  active: boolean;
  targetControlId: string | null;
  lastMessage: MidiMessage | null;
}

// ============================================================================
// Hook Return Type
// ============================================================================

export interface WebMidiHook {
  // State
  isSupported: boolean;
  isConnected: boolean;
  error: string | null;

  // Ports
  inputs: MidiPort[];
  outputs: MidiPort[];
  selectedInputId: string | null;
  selectedOutputId: string | null;

  // Actions
  requestAccess: () => Promise<boolean>;
  selectInput: (id: string | null) => void;
  selectOutput: (id: string | null) => void;
  sendMessage: (data: Uint8Array) => void;

  // MIDI Learn
  learnState: MidiLearnState;
  startLearn: (targetControlId: string) => void;
  stopLearn: () => void;

  // Message stream (for advanced usage)
  messages$: Observable<MidiMessage> | null;
}

// ============================================================================
// Hook Implementation
// ============================================================================

export function useWebMidi(): WebMidiHook {
  // State
  const [isSupported] = useState(() => typeof navigator !== 'undefined' && 'requestMIDIAccess' in navigator);
  const [isConnected, setIsConnected] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [inputs, setInputs] = useState<MidiPort[]>([]);
  const [outputs, setOutputs] = useState<MidiPort[]>([]);
  const [selectedInputId, setSelectedInputId] = useState<string | null>(null);
  const [selectedOutputId, setSelectedOutputId] = useState<string | null>(null);
  const [learnState, setLearnState] = useState<MidiLearnState>({
    active: false,
    targetControlId: null,
    lastMessage: null,
  });

  // Refs
  const midiAccessRef = useRef<MIDIAccess | null>(null);
  const messagesSubject = useRef<Subject<MidiMessage>>(new Subject());
  const destroyRef = useRef<Subject<void>>(new Subject());
  const activeInputRef = useRef<MIDIInput | null>(null);

  // Update port lists from MIDI access
  const updatePorts = useCallback((access: MIDIAccess) => {
    const inputPorts: MidiPort[] = [];
    const outputPorts: MidiPort[] = [];

    access.inputs.forEach((input) => {
      inputPorts.push(toMidiPort(input));
    });

    access.outputs.forEach((output) => {
      outputPorts.push(toMidiPort(output));
    });

    setInputs(inputPorts);
    setOutputs(outputPorts);
  }, []);

  // Handle incoming MIDI message
  const handleMidiMessage = useCallback((event: MIDIMessageEvent) => {
    if (!event.data) return;

    const message = parseMidiMessage(
      new Uint8Array(event.data),
      event.timeStamp
    );

    // Emit to observable stream
    messagesSubject.current.next(message);

    // Update learn state if active
    setLearnState((prev) => {
      if (prev.active) {
        return { ...prev, lastMessage: message };
      }
      return prev;
    });
  }, []);

  // Select input port
  const selectInput = useCallback((id: string | null) => {
    // Disconnect previous input
    if (activeInputRef.current) {
      activeInputRef.current.onmidimessage = null;
      activeInputRef.current = null;
    }

    setSelectedInputId(id);

    if (!id || !midiAccessRef.current) {
      return;
    }

    const input = midiAccessRef.current.inputs.get(id);
    if (input) {
      input.onmidimessage = handleMidiMessage;
      activeInputRef.current = input;
    }
  }, [handleMidiMessage]);

  // Select output port
  const selectOutput = useCallback((id: string | null) => {
    setSelectedOutputId(id);
  }, []);

  // Send MIDI message
  const sendMessage = useCallback((data: Uint8Array) => {
    if (!selectedOutputId || !midiAccessRef.current) {
      console.warn('No output selected for MIDI send');
      return;
    }

    const output = midiAccessRef.current.outputs.get(selectedOutputId);
    if (output) {
      output.send(Array.from(data));
    }
  }, [selectedOutputId]);

  // Request MIDI access
  const requestAccess = useCallback(async (): Promise<boolean> => {
    if (!isSupported) {
      setError('Web MIDI API is not supported in this browser');
      return false;
    }

    try {
      const access = await navigator.requestMIDIAccess({ sysex: true });
      midiAccessRef.current = access;

      // Initial port enumeration
      updatePorts(access);

      // Listen for connection changes
      access.onstatechange = () => {
        updatePorts(access);
      };

      setIsConnected(true);
      setError(null);

      // Auto-select first Sway port if available
      access.inputs.forEach((input) => {
        if (input.name?.toLowerCase().includes('sway')) {
          selectInput(input.id);
        }
      });

      access.outputs.forEach((output) => {
        if (output.name?.toLowerCase().includes('sway')) {
          selectOutput(output.id);
        }
      });

      return true;
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to access MIDI devices';
      setError(message);
      setIsConnected(false);
      return false;
    }
  }, [isSupported, updatePorts, selectInput, selectOutput]);

  // MIDI Learn: Start
  const startLearn = useCallback((targetControlId: string) => {
    setLearnState({
      active: true,
      targetControlId,
      lastMessage: null,
    });
  }, []);

  // MIDI Learn: Stop
  const stopLearn = useCallback(() => {
    setLearnState({
      active: false,
      targetControlId: null,
      lastMessage: null,
    });
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      destroyRef.current.next();
      destroyRef.current.complete();
      messagesSubject.current.complete();

      if (activeInputRef.current) {
        activeInputRef.current.onmidimessage = null;
      }
    };
  }, []);

  return {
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
    sendMessage,
    learnState,
    startLearn,
    stopLearn,
    messages$: messagesSubject.current.asObservable(),
  };
}

// ============================================================================
// Utility: Create message filter
// ============================================================================

export function filterMidiMessages(
  messages$: Observable<MidiMessage>,
  types: MidiMessageKind[]
): Observable<MidiMessage> {
  return messages$.pipe(
    filter((msg) => types.includes(msg.type as MidiMessageKind))
  );
}

// ============================================================================
// Utility: Wait for next message (for MIDI learn)
// ============================================================================

export function waitForNextMessage(
  messages$: Observable<MidiMessage>,
  types?: MidiMessageKind[],
  timeoutMs: number = 10000
): Promise<MidiMessage | null> {
  return new Promise((resolve) => {
    const timeout = setTimeout(() => {
      resolve(null);
    }, timeoutMs);

    let stream = messages$;
    if (types) {
      stream = filterMidiMessages(messages$, types);
    }

    const subscription = stream.subscribe((message) => {
      clearTimeout(timeout);
      subscription.unsubscribe();
      resolve(message);
    });
  });
}
