import { HealthData } from "../../models/HealthData/HealthDataProvider";
import firestore from '@react-native-firebase/firestore';

export interface HealthDataObserver {
    update(data: HealthData): void;
}

export class HealthDataController implements HealthDataObserver {
    private userId: string = '';
    private userName: string = '';

    constructor(userId: string, name: string) {
        this.userId = userId;
        this.userName = name;
    }

    update(data: HealthData): void {
        firestore()
            .collection('HealthData')
            .doc(this.userId)
            .set(
                {
                    displayName: this.userName,
                    heartRate: data.heartRate,
                    activeCalories: data.activeCalories,
                    updatedAt: firestore.FieldValue.serverTimestamp(),
                },
                { merge: true }
            )
            .catch(error => console.error('Error updating health data:', error));
    }

}
