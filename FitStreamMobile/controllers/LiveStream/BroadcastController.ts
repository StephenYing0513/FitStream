// BroadcastController.ts
import {useCallback, useRef, useEffect} from 'react';
import {Alert, AppState} from 'react-native';
import {
  CameraPreviewAspectMode,
  IAudioStats,
  ITransmissionStatistics,
  IBroadcastSessionError,
  IIVSBroadcastCameraView,
  StateStatusUnion,
} from 'amazon-ivs-react-native-broadcast';
import {
  BroadcastModel,
  SessionReadyStatus,
  ExtendedStateStatusUnion,
} from '../../models/LiveStream/BroadcastModel';

import {
  BroadcastCommandInvoker,
  StartBroadcastCommand,
  StopBroadcastCommand,
  ToggleCameraPositionCommand,
  ToggleCameraOffCommand,
  ToggleMuteCommand,
  ToggleMirrorCommand,
} from '../../models/LiveStream/BroadcastCommands';

export class BroadcastController {
  private model: BroadcastModel;
  private cameraRef: React.RefObject<IIVSBroadcastCameraView | null> = {
    current: null,
  };
  private commandInvoker: BroadcastCommandInvoker;

  constructor(model: BroadcastModel) {
    this.model = model;
    // Initialize command invoker
    this.commandInvoker = new BroadcastCommandInvoker();
  }

  // Clean up
  dispose(): void {
    // No observer to remove anymore
  }

  setCameraRef(cameraViewRef: React.RefObject<IIVSBroadcastCameraView | null>) {
    this.cameraRef = cameraViewRef;
  }

  handleIsBroadcastReady = (isReady: boolean): void => {
    this.model.updateReadyStatus(isReady);
  };

  handleBroadcastStateChanged = (status: StateStatusUnion): void => {
    this.model.updateStateStatus(status);
  };

  handleBroadcastAudioStats = (stats: IAudioStats): void => {
    this.model.updateAudioStats(stats);
  };

  handleTransmissionStatisticsChanged = (
    stats: ITransmissionStatistics,
  ): void => {
    this.model.updateTransmissionStatistics(stats);
  };

  handleBroadcastError = (exception: IBroadcastSessionError): void => {
    Alert.alert('Broadcast session error', exception.detail);
  };

  handleError = (errorMessage: string): void => {
    Alert.alert('Internal module error', errorMessage);
  };

  handleMediaServicesWereLost = (): void => {
    Alert.alert('The media server is terminated.');
  };

  handleMediaServicesWereReset = (): void => {
    Alert.alert('The media server is restarted.');
  };

  handleAudioSessionInterrupted = (): void => {
    Alert.alert('The audio session is interrupted.');
  };

  handleAudioSessionResumed = (): void => {
    Alert.alert('The audio session is resumed.');
  };

  // Using Command pattern for these operations
  toggleCameraOff = (): void => {
    this.commandInvoker.execute(
      new ToggleCameraOffCommand(this.model, this.cameraRef),
    );
  };

  toggleMute = (): void => {
    this.commandInvoker.execute(
      new ToggleMuteCommand(this.model, this.cameraRef),
    );
  };

  toggleMirror = (): void => {
    this.commandInvoker.execute(
      new ToggleMirrorCommand(this.model, this.cameraRef),
    );
  };

  toggleCameraPosition = (): void => {
    this.commandInvoker.execute(
      new ToggleCameraPositionCommand(this.model, this.cameraRef),
    );
  };

  setAspectMode = (mode: CameraPreviewAspectMode): void => {
    this.model.setAspectMode(mode);
  };

  getBroadcastState = (): ExtendedStateStatusUnion => {
    return this.model.stateStatus;
  };

  // Execute StartBroadcastCommand
  startBroadcast = async (): Promise<void> => {
    await this.commandInvoker.execute(
        new StartBroadcastCommand(this.model, this.cameraRef),
    );
  };

  // Execute StopBroadcastCommand
  stopBroadcast = async (): Promise<void> => {
    await this.commandInvoker.execute(
      new StopBroadcastCommand(this.model, this.cameraRef),
    );
  };
}

export const useBroadcastController = () => {
  const model = useRef(new BroadcastModel()).current;
  const cameraViewRef = useRef<IIVSBroadcastCameraView>(null);
  const controllerRef = useRef<BroadcastController | null>(null);

  useEffect(() => {
    if (!controllerRef.current) {
      controllerRef.current = new BroadcastController(model);
    }
    controllerRef.current.setCameraRef(cameraViewRef);

    const subscription = AppState.addEventListener('change', nextAppState => {
      // Check if broadcast is connected before stopping
      const state = controllerRef.current?.getBroadcastState();
      if (nextAppState === 'background' && state === 'CONNECTED') {
        console.log('App backgrounded, stopping broadcast.');
        controllerRef.current?.stopBroadcast();
      }
    });

    model.setAspectMode('fill');

    return () => {
      subscription.remove();
      // Clean up the controller
      controllerRef.current?.dispose();
    };
  }, [model]);

  useEffect(() => {
    if (model.readyStatus === SessionReadyStatus.NotReady) {
      Alert.alert(
        'Sorry, something went wrong :(',
        'Broadcast session is not ready. Please try again.',
      );
    }
  }, [model.readyStatus]);

  return {
    model,
    cameraViewRef,
    controller:
      controllerRef.current || new BroadcastController(model),
    startBroadcast: () => controllerRef.current?.startBroadcast(),
    stopBroadcast: () => controllerRef.current?.stopBroadcast(),
  };
};
