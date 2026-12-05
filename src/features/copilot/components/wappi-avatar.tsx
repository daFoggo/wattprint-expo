import { Image } from 'expo-image';

const images = {
  idle: require('../../../../assets/images/wappi-idle.png'),
  playful: require('../../../../assets/images/wappi-playful.png'),
  happy: require('../../../../assets/images/wappi-happy.png'),
};

export function WappiAvatar({ state, size }: { state: keyof typeof images; size: number }) {
  return (
    <Image
      accessible={false}
      source={images[state]}
      style={{ width: size, height: size }}
      contentFit="contain"
    />
  );
}
