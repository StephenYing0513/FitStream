// BroadcastCommands.ts
/*
    Design Pattern: Command
    This file contains the commands for the broadcast model.
    The design pattern is necessary because we may have more UI 
    elements that need to execute the same command.
    The command pattern allows us to encapsulate the command in a class
    and execute it later.
*/


import {Alert} from 'react-native';
import auth from '@react-native-firebase/auth';
import {IIVSBroadcastCameraView} from 'amazon-ivs-react-native-broadcast';
import {
  BroadcastModel,
  WAITING_FOR_CONNECTION,
  WAITING_FOR_DISCONNECTION,
} from './BroadcastModel';
import {createChannel} from '../../utils/ivsUtil';

/**
 * Command interface for broadcast operations
 */
export interface Command {
  execute(): Promise<void>;
}

/**
 * Base class for broadcast commands that need access to the model and camera
 */
export abstract class BroadcastCommand implements Command {
  protected model: BroadcastModel;
  protected cameraRef: React.RefObject<IIVSBroadcastCameraView | null>;

  constructor(
    model: BroadcastModel,
    cameraRef: React.RefObject<IIVSBroadcastCameraView | null>,
  ) {
    this.model = model;
    this.cameraRef = cameraRef;
  }
  protected checkCameraRef(): boolean {
    if (!this.cameraRef.current) {
      Alert.alert('Error', 'Camera component not available.');
      return false;
    }
    return true;
  }
  abstract execute(): Promise<void>;
}

/**
 * Command for starting broadcast
 */
export class StartBroadcastCommand extends BroadcastCommand {
  async execute(): Promise<void> {
    this.model.updateStateStatus(WAITING_FOR_CONNECTION);
    const currentState = this.model.stateStatus;
    console.log('Executing StartBroadcastCommand from state:', currentState);

    if (!this.checkCameraRef()) {
      return;
    }

    if (currentState === 'CONNECTED' || currentState === 'CONNECTING') {
      Alert.alert('Notice', `Already ${currentState.toLowerCase()}.`);
      return;
    }

    try {
      // Set waiting for connection state
      this.model.updateStateStatus(WAITING_FOR_CONNECTION);

      const token = await auth().currentUser?.getIdToken();
      if (!token) {
        Alert.alert('Error', 'Authentication required. Please log in again.');
        this.model.updateStateStatus('ERROR');
        return;
      }

      const channelData = await createChannel(token);
      if (!channelData || !channelData.rtmpEndpoint || !channelData.streamKey) {
        Alert.alert('Error', 'Invalid channel configuration received.');
        this.model.updateStateStatus('ERROR');
        return;
      }

      if (channelData.live) {
        Alert.alert('Cannot start broadcast', 'Channel is already live.');
        this.model.updateStateStatus('ERROR');
        return;
      }

      const rtmp = 'rtmps://' + channelData.rtmpEndpoint;
      const key = channelData.streamKey;

      // Update model config
      this.model.streamConfig.rtmpsUrl = rtmp;
      this.model.streamConfig.streamKey = key;
      
      if (channelData.channelName) {
        const channelId = channelData.channelName.split('-').pop() || '';
        console.log('Setting channelId in model:', channelId);
        this.model.streamConfig.channelId = channelId;
      }

      // Short delay might be needed depending on component readiness
      setTimeout(() => {
        this.cameraRef.current?.start({rtmpsUrl: rtmp, streamKey: key});
        // State change to CONNECTING/CONNECTED should be handled by handleBroadcastStateChanged callback
      }, 50);
    } catch (error: any) {
      console.error('Error starting broadcast:', error);
      Alert.alert(
        'Error',
        `Failed to start broadcast: ${error.message || 'Please try again.'}`,
      );
      this.model.updateStateStatus('ERROR');
    }
  }
}

/**
 * Command for stopping broadcast
 */
export class StopBroadcastCommand extends BroadcastCommand {
  async execute(): Promise<void> {
    const currentState = this.model.stateStatus;
    console.log('Executing StopBroadcastCommand from state:', currentState);

    if (!this.checkCameraRef()) {
      return;
    }

    if (currentState === 'DISCONNECTED' || currentState === 'ERROR') {
      Alert.alert('Notice', 'Not currently broadcasting.');
      return;
    }

    // Ask user to confirm stop

    Alert.alert('Stop Broadcast', 'Are you sure you want to stop the broadcast?', [
      {text: 'Cancel', style: 'cancel'},
      {text: 'Stop', style: 'destructive', onPress: () => {
        // Set waiting for disconnection state
        this.model.updateStateStatus(WAITING_FOR_DISCONNECTION);

        this.cameraRef.current?.stop();

        // State change to DISCONNECTED should be handled by handleBroadcastStateChanged callback
        return Promise.resolve();
      }},
    ]);
  }
}

/**
 * Command for toggling camera position
 */
export class ToggleCameraPositionCommand extends BroadcastCommand {
  async execute(): Promise<void> {
    this.model.toggleCameraPosition();
    return Promise.resolve();
  }
}

/**
 * Command for toggling camera on/off
 */
export class ToggleCameraOffCommand extends BroadcastCommand {
  async execute(): Promise<void> {
    this.model.toggleCameraOff();
    return Promise.resolve();
  }
}

/**
 * Command for toggling audio mute
 */
export class ToggleMuteCommand extends BroadcastCommand {
  async execute(): Promise<void> {
    this.model.toggleMute();
    return Promise.resolve();
  }
}

/**
 * Command for toggling mirror mode
 */
export class ToggleMirrorCommand extends BroadcastCommand {
  async execute(): Promise<void> {
    this.model.toggleMirror();
    return Promise.resolve();
  }
}

/**
 * Command invoker class that keeps a history of commands
 */
export class BroadcastCommandInvoker {
  private history: Command[] = [];

  execute(command: Command): Promise<void> {
    this.history.push(command);
    return command.execute();
  }

  getCommandHistory(): Command[] {
    return [...this.history];
  }
}
