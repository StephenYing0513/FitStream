import { HealthData } from "./HealthDataProvider";
import { HealthDataObserver } from "../../controllers/HealthData/HealthDataController";
import { HealthDataProvider } from "./HealthDataProvider";

export class HealthDataObservable {
    private observers: HealthDataObserver[] = [];
    private currentHealthData: HealthData = { heartRate: 0, activeCalories: 0 };
    private provider: HealthDataProvider;
    private notifyIntervalId: NodeJS.Timeout | null = null;

    constructor(provider: HealthDataProvider) {
        this.provider = provider;
        this.startFetchingHealthData();
    }

    public registerObserver(observer: HealthDataObserver): void {
        this.observers.push(observer);
    }

    public removeObserver(observer: HealthDataObserver): void {
        this.observers = this.observers.filter(o => o !== observer);
    }

    private async updateHealthData(): Promise<void> {
        try {
            const heartRate = await this.provider.getCurrentHeartRate();
            const activeCalories = await this.provider.getActiveEnergyBurned();
            this.currentHealthData = {heartRate, activeCalories};
            this.notifyObservers();
        } catch (err) {
            console.error("Error updating health data:", err);
        }
    }

    private notifyObservers(): void {
        this.observers.forEach(observer => observer.update(this.currentHealthData));
    }

    private startFetchingHealthData(): void {
        this.notifyIntervalId = setInterval(() => {
            this.updateHealthData();
        }, 10000);  // update every 10 secs
    }

    public endFetchingHealthData(): void {
        if (this.notifyIntervalId) {
            clearInterval(this.notifyIntervalId);
            this.notifyIntervalId = null;
        }
    }
}
