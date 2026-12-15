import { render, screen } from '@testing-library/react-native';

import { GluestackUIProvider } from '@/components/ui/gluestack-ui-provider';
import { PeerScale } from '@/screens/stats/components/peer-scale';

const cohort = {
  p10: 130,
  p33: 187,
  p66: 274,
  p90: 403,
};

function renderScale(kwh: number) {
  return render(
    <GluestackUIProvider>
      <PeerScale
        kwh={kwh}
        cohort={cohort}
        locale="vi"
        yourLabel="Nhà bạn"
        lowLabel="Thấp nhất 10%"
        typicalLabel="Trung bình"
        highLabel="Cao nhất 10%"
        accessibilityLabel={`Nhà bạn dùng ${kwh} kWh`}
      />
    </GluestackUIProvider>,
  );
}

test('positions the marker using shareBelow percentiles and shows p10, median and p90 labels', async () => {
  await renderScale(130);
  expect(screen.getByRole('image', { name: 'Nhà bạn dùng 130 kWh' })).toBeTruthy();
  const marker = screen.getByTestId('peer-scale-marker');
  expect(marker.props.style).toEqual(expect.objectContaining({ left: '10%' }));
  expect(screen.getAllByText('130 kWh')).toHaveLength(2);
  expect(screen.getByText('231 kWh')).toBeTruthy();
  expect(screen.getByText('403 kWh')).toBeTruthy();
});

test('clamps marker position between 0% and 100% for extreme values', async () => {
  await renderScale(5000);
  expect(screen.getByTestId('peer-scale-marker').props.style).toEqual(
    expect.objectContaining({ left: '100%' }),
  );
});
