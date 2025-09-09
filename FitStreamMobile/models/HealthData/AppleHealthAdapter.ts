import { NativeModules } from 'react-native';
const AppleHealthKit = NativeModules.AppleHealthKit;

import { HealthDataProvider } from './HealthDataProvider';

const permissions = {
    permissions: {
        read: [
            AppleHealthKit.Constants.Permissions.HeartRate,
            AppleHealthKit.Constants.Permissions.ActiveEnergyBurned,
        ],
    },
};

AppleHealthKit.initHealthKit(permissions, (error: string) => {
    if (error) {
        console.error('Error initializing HealthKit:', error);
        return;
    }
    console.log('HealthKit initialized successfully');
});


export class AppleHealthAdapter implements HealthDataProvider {
    async getCurrentHeartRate(): Promise<number> {
        return new Promise((resolve, reject) => {
            // Example query options; adjust as needed.
            const options = {
                unit: 'bpm',
                startDate: new Date(Date.now() - 5 * 60 * 1000).toISOString(), // Last 5 minutes
                endDate: new Date().toISOString(),
                limit: 1, // Fetch only the latest sample
                ascending: false,
            };

            AppleHealthKit.getHeartRateSamples(options, (err: string, results: Array<{ value: number; startDate: string; endDate: string }>) => {
                if (err) {
                    console.error('Error fetching heart rate samples:', err);
                    return reject(err);
                }

                if (results.length > 0) {
                    const latestHeartRate = results[0].value;
                    console.log(`Latest heart rate: ${latestHeartRate} bpm`);
                    resolve(latestHeartRate);
                } else {
                    console.log('No heart rate data available');
                    resolve(0);
                }
            });
        });
    }

    async getActiveEnergyBurned(): Promise<number> {
        return new Promise((resolve, reject) => {
            // Define query options; adjust as needed.
            const now = new Date();
            const twoHoursAgo = new Date(now.getTime() - 2 * 60 * 60 * 1000);

            const options = {
                startDate: twoHoursAgo.toISOString(), // required: e.g., April 1, 2025
                endDate: now.toISOString(),             // optional: defaults to now
                ascending: false,                              // optional: get latest first
                includeManuallyAdded: true,                    // optional
            };

            AppleHealthKit.getActiveEnergyBurned(options, (err: Object, results: Array<{ startDate: string; endDate: string; value: number }>) => {
                    if (err) {
                        console.error('Error fetching active energy burned:', err);
                        return reject(err);
                    }
                    console.log('Active energy burned samples:', results);
                    resolve(results.value)
                    // Each result contains startDate, endDate, and value (in kilocalories)
                }
            );
        });
    }
}
