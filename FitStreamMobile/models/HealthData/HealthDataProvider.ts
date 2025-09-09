export interface HealthDataProvider {

    /**
   * @returns A promise that resolves to the heart rate value (in bpm).
   */
    getCurrentHeartRate(): Promise<number>;

    /**
   * @returns A promise that resolves to the active energy burned value (in kilocalories).
   */
    getActiveEnergyBurned(): Promise<number>;
}

export interface HealthData {
    heartRate: number;
    activeCalories: number;
}