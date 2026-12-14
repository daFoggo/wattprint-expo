import { StyledImage } from '@/components/shared/styled-image';

// Brand-mandated four-colour Google "G" mark (assets/images/google.svg).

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
