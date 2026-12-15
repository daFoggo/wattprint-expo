import Constants from 'expo-constants';

export const getAppVersion = () => Constants.expoConfig?.version ?? '0.0.0';
