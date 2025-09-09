import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Animated, Easing, Image, Pressable, Modal, TouchableOpacity, FlatList, Dimensions } from 'react-native';
import firestore from '@react-native-firebase/firestore';

export interface HealthDataViewProps {
    heartRate: number | null;
    activeEnergy: number | null;
}

const HealthDataView: React.FC<HealthDataViewProps> = ({ heartRate, activeEnergy }) => {
    const scaleAnim = useRef(new Animated.Value(1)).current;
    const [modalVisible, setModalVisible] = React.useState(false);
    const [leaderboard, setLeaderboard] = React.useState<Array<{ displayName: string; heartRate: number; activeCalories: number }>>([]);
    const intervalRef = useRef<NodeJS.Timeout | null>(null);

    const fetchLeaderboard = async () => {
      try {
        const snapshot = await firestore()
          .collection('HealthData')
          .orderBy('activeCalories', 'desc')
          .limit(10)
          .get();
        const list = snapshot.docs.map(doc => {
          const data = doc.data();
          return {
            displayName: data.displayName as string,
            heartRate: data.heartRate as number,
            activeCalories: data.activeCalories as number,
          };
        });
        setLeaderboard(list);
      } catch (err) {
        console.error('Error fetching leaderboard:', err);
      }
    };

    useEffect(() => {
        const pulse = Animated.loop(
            Animated.sequence([
                Animated.timing(scaleAnim, {
                    toValue: 1.2,           // enlarge to 120%
                    duration: 300,         // on the “beat”
                    easing: Easing.out(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.timing(scaleAnim, {
                    toValue: 1.0,           // back to normal
                    duration: 300,
                    easing: Easing.in(Easing.quad),
                    useNativeDriver: true,
                }),
                Animated.delay(Math.max(600, 60000 / (heartRate || 60))),
            ])
        );
        pulse.start();

        return () => pulse.stop();
    }, [heartRate, scaleAnim]);

    useEffect(() => {
      if (modalVisible) {
        // Fetch immediately and then every 10 seconds
        fetchLeaderboard();
        intervalRef.current = setInterval(fetchLeaderboard, 10000);
      } else {
        // Modal closed: clear the interval
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
          intervalRef.current = null;
        }
      }
      // Cleanup 
      return () => {
        if (intervalRef.current) {
          clearInterval(intervalRef.current);
        }
      };
    }, [modalVisible]);

    

    return (
        <>
            <Pressable onPress={() => setModalVisible(true)} style={styles.hoverView}>
                <View style={styles.infoRow}>
                    <Animated.View style={{ transform: [{ scale: scaleAnim }] }}>
                        <Image
                            source={require('../../public/assets/heart.png')}
                            style={styles.iconStyle}
                        />
                    </Animated.View>
                    <Text style={styles.hoverText}>
                        {heartRate !== null ? heartRate : '-'} bpm
                    </Text>
                </View>
                <View style={styles.infoRow}>
                    <Image
                        source={require('../../public/assets/speed.png')}
                        style={styles.iconStyle}
                    />
                    <Text style={styles.hoverText}>
                        {activeEnergy !== null ? activeEnergy : '-'} kCal
                    </Text>
                </View>
            </Pressable>
            <Modal
                visible={modalVisible}
                transparent
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <TouchableOpacity style={styles.modalOverlay} onPress={() => setModalVisible(false)}>
                    <View style={styles.modalSheet}>
                        <Text style={styles.modalTitle}>Leaderboard</Text>
                        <FlatList
                            data={leaderboard}
                            keyExtractor={(_, idx) => idx.toString()}
                            contentContainerStyle={{ alignItems: 'center' }}
                            renderItem={({ item, index }) => {
                                const backgroundColor =
                                    index === 0 ? '#C59E01' : // gold
                                        index === 1 ? '#71706e' : // silver
                                            index === 2 ? '#CE8946' : 'transparent';
                                const rowStyle = [styles.modalItemRow, { backgroundColor }];
                                return (
                                    <View style={rowStyle}>
                                        <Text style={styles.modalItem}>{index + 1}     {item.displayName}</Text>
                                        <Text style={styles.modalItem}>{item.heartRate} ♥️</Text>
                                        <Text style={styles.modalItem}>{item.activeCalories} kCal</Text>
                                    </View>
                                );
                            }}
                        />
                    </View>
                </TouchableOpacity>
            </Modal>
        </>
    );

};

const styles = StyleSheet.create({
    hoverView: {
        position: 'absolute',
        top: 10,
        right: 10,
        backgroundColor: 'rgba(0,0,0,0.6)',
        padding: 20,
        borderRadius: 8,
        zIndex: 1000,
    },
    hoverText: {
        color: '#fff',
        fontSize: 18,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 10,
    },
    iconStyle: {
        width: 32,
        height: 32,
        marginRight: 12,
    },
    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalSheet: {
        backgroundColor: 'rgba(0,0,0,0.5)',
        padding: 16,
        borderTopLeftRadius: 12,
        borderTopRightRadius: 12,
        height: Dimensions.get('window').height * 0.5,
    },
    modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 8, color: '#fff' },
    modalItem: {
        fontSize: 16,
        marginBottom: 8,
        color: '#fff',
    },
    modalItemRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
        paddingVertical: 6,
        paddingHorizontal: 16,
        borderRadius: 12,
        marginBottom: 4,
    },
});

export default HealthDataView;