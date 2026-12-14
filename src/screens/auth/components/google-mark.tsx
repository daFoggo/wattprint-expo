import { Image } from 'expo-image';
import { withUniwind } from 'uniwind';

// Brand-mandated four-colour Google "G" mark (assets/images/google.svg).
const StyledImage = withUniwind(Image);

export function GoogleMark() {
  return (
    <StyledImage
      accessible={false}
      source={require('../../../../assets/images/google.svg')}
      className="size-5"
      contentFit="contain"
    />
  );
}
