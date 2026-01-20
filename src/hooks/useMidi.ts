import { useEffect, useCallback, useState } from 'react';
import { useStore } from '../store/useStore';

// Teenage Engineering manufacturer ID
const TE_MANUFACTURER_ID = [0x00, 0x20, 0x76];

interface MidiHookReturn {
  connect: () => Promise<void>;
  disconnect: () => void;
  isConnected: boolean;
  deviceName: string | null;
  error: string | null;
  sendSample: (slotIndex: number, audioData: ArrayBuffer) => Promise<void>;
  requestSampleList: () => Promise<void>;
}

export function useMidi(): MidiHookReturn {
  const { device, setDevice } = useStore();
  const [error, setError] = useState<string | null>(null);

  const handleTESysEx = useCallback((data: Uint8Array) => {
    // Parse TE-specific SysEx commands
    // This would need reverse engineering of the actual protocol
    console.log('Received TE SysEx:', data);

    // TODO: Handle different message types
    // - Sample list response
    // - Sample data response
    // - Status messages
  }, []);

  const handleMidiMessage = useCallback((event: Event) => {
    const midiEvent = event as MIDIMessageEvent;
    const data = midiEvent.data;
    if (!data) return;

    // Check for SysEx message (starts with 0xF0, ends with 0xF7)
    if (data[0] === 0xF0 && data[data.length - 1] === 0xF7) {
      // Check manufacturer ID
      if (data[1] === TE_MANUFACTURER_ID[0] &&
          data[2] === TE_MANUFACTURER_ID[1] &&
          data[3] === TE_MANUFACTURER_ID[2]) {
        handleTESysEx(data.slice(4, -1) as unknown as Uint8Array);
      }
    }
  }, [handleTESysEx]);

  const connect = useCallback(async () => {
    try {
      setError(null);

      // Request MIDI access with SysEx support
      const midiAccess = await navigator.requestMIDIAccess({ sysex: true });

      // Find EP-40 device
      let foundInput: MIDIInput | undefined;
      let foundOutput: MIDIOutput | undefined;

      midiAccess.inputs.forEach((input) => {
        if (input.name?.includes('EP-40') || input.manufacturer?.toLowerCase().includes('teenage')) {
          foundInput = input;
        }
      });

      midiAccess.outputs.forEach((output) => {
        if (output.name?.includes('EP-40') || output.manufacturer?.toLowerCase().includes('teenage')) {
          foundOutput = output;
        }
      });

      if (!foundInput || !foundOutput) {
        throw new Error('EP-40 not found. Please connect your device and try again.');
      }

      // Open the ports
      await foundInput.open();
      await foundOutput.open();

      // Set up message handler
      foundInput.addEventListener('midimessage', handleMidiMessage);

      setDevice({
        connected: true,
        deviceName: foundInput.name || 'EP-40',
        midiInput: foundInput,
        midiOutput: foundOutput,
      });

      console.log('Connected to EP-40');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to connect to MIDI device';
      setError(message);
      console.error('MIDI connection error:', err);
    }
  }, [setDevice, handleMidiMessage]);

  const disconnect = useCallback(() => {
    if (device.midiInput) {
      device.midiInput.removeEventListener('midimessage', handleMidiMessage);
      device.midiInput.close();
    }
    if (device.midiOutput) {
      device.midiOutput.close();
    }
    setDevice({
      connected: false,
      deviceName: null,
      midiInput: null,
      midiOutput: null,
    });
  }, [device.midiInput, device.midiOutput, setDevice, handleMidiMessage]);

  const sendSysEx = useCallback((_command: number, _payload: Uint8Array) => {
    if (!device.midiOutput) {
      console.error('No MIDI output available');
      return;
    }

    // Build SysEx message
    // const message = new Uint8Array([
    //   0xF0, // SysEx start
    //   ...TE_MANUFACTURER_ID,
    //   command,
    //   ...payload,
    //   0xF7, // SysEx end
    // ]);

    // device.midiOutput.send(message);
    console.log('sendSysEx called');
  }, [device.midiOutput]);

  const sendSample = useCallback(async (slotIndex: number, audioData: ArrayBuffer) => {
    if (!device.midiOutput) {
      throw new Error('Not connected to device');
    }

    // TODO: Implement actual sample upload protocol
    // This requires reverse engineering the EP-40's SysEx protocol
    // The sample data would need to be:
    // 1. Converted to the correct format (likely 16-bit PCM)
    // 2. Resampled to device sample rate
    // 3. Split into chunks for transmission
    // 4. Wrapped in appropriate SysEx messages

    console.log(`Would send sample to slot ${slotIndex}, size: ${audioData.byteLength}`);
  }, [device.midiOutput]);

  const requestSampleList = useCallback(async () => {
    // TODO: Send request for current sample assignments
    // This would query the device for what samples are loaded where
    sendSysEx(0x01, new Uint8Array([]));
    console.log('Requesting sample list from device');
  }, [sendSysEx]);

  // Clean up on unmount
  useEffect(() => {
    return () => {
      if (device.connected) {
        disconnect();
      }
    };
  }, [device.connected, disconnect]);

  return {
    connect,
    disconnect,
    isConnected: device.connected,
    deviceName: device.deviceName,
    error,
    sendSample,
    requestSampleList,
  };
}
