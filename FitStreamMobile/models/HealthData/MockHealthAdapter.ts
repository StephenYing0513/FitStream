import { HealthDataProvider } from './HealthDataProvider';

export class MockHealthAdapter implements HealthDataProvider {
    async getCurrentHeartRate(): Promise<number> {
        return new Promise( (resolve) => {
            const heartRate = Math.floor(60 + Math.random() * 60);  // mock between 60 and 100 bpm
            resolve(heartRate);
        });
    }

    async getActiveEnergyBurned(): Promise<number> {
        return new Promise((resolve) => {
            const activeEnergy = Math.floor(150 + Math.random() * 50);  // mock between 150 - 50 kcal
            resolve(activeEnergy);
        });
    }
}
