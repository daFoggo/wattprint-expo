import { fireEvent, render, screen } from '@testing-library/react-native';

import '@/i18n';
import { ApiError, NetworkError } from '@/lib/errors';
import en from '@/i18n/locales/en.json';
import { Button, ButtonText } from '@/components/ui/button';
import { EmptyState } from '@/components/states/empty-state';
import { ErrorState } from '@/components/states/error-state';
import { Bone, Skeleton } from '@/components/states/skeleton';
import { OfflineState } from '@/components/states/offline-state';
import { PreviewState } from '@/components/states/preview-state';
import { isQueryPending, QueryState } from '@/components/states/query-state';
import { StaleQueryBanner } from '@/components/states/stale-query-banner';

describe('Skeleton', () => {
  it('is announced as loading, with a custom label when given', async () => {
    await render(
      <>
        <Skeleton>
          <Bone />
        </Skeleton>
        <Skeleton label="Loading usage" />
      </>,
    );
    expect(screen.getAllByRole('progressbar')[0].props.accessibilityLabel).toBe(en.states.loading);
    expect(screen.getByLabelText('Loading usage')).toBeTruthy();
  });
});

describe('EmptyState', () => {
  it('shows a default title and optional description', async () => {
    await render(<EmptyState description="Add a reading" />);
    expect(screen.getByText(en.states.emptyTitle)).toBeTruthy();
    expect(screen.getByText('Add a reading')).toBeTruthy();
  });

  it('renders its children as the action slot', async () => {
    const onPress = jest.fn();
    await render(
      <EmptyState title="No data">
        <Button onPress={onPress}>
          <ButtonText>Add</ButtonText>
        </Button>
      </EmptyState>,
    );
    expect(screen.getByRole('header')).toHaveTextContent('No data');
    await fireEvent.press(screen.getByText('Add'));
    expect(onPress).toHaveBeenCalledTimes(1);
  });

  it('renders no action slot without children', async () => {
    await render(<EmptyState testID="empty" title="No data" />);
    expect(screen.getByTestId('empty').children).toHaveLength(1);
  });
});

describe('OfflineState', () => {
  it('shows the generic offline copy in the paused state', async () => {
    await render(<OfflineState />);
    expect(screen.getByText(en.states.pausedTitle)).toBeTruthy();
    expect(screen.getByText(en.states.pausedDescription)).toBeTruthy();
  });

  it('allows a custom description and a layout className', async () => {
    await render(<OfflineState testID="offline" description="Products later" className="p-0" />);
    expect(screen.getByText('Products later')).toBeTruthy();
    expect(screen.getByTestId('offline').props.className).toContain('p-0');
  });
});

describe('state layout className', () => {
  it('merges className over the full-screen base so states can be used inline', async () => {
    await render(
      <>
        <EmptyState testID="e" className="flex-none p-2" />
        <ErrorState testID="r" error={new Error('x')} className="flex-none p-2" />
      </>,
    );
    for (const id of ['e', 'r']) {
      const className = screen.getByTestId(id).props.className as string;
      expect(className).toContain('flex-none');
      expect(className).not.toContain('flex-1');
      expect(className).toContain('p-2');
      expect(className).not.toContain('p-6');
    }
  });

  it('keeps the full-screen base by default', async () => {
    await render(<EmptyState testID="e" title="x" />);
    expect(screen.getByTestId('e').props.className).toContain('flex-1');
  });
});

describe('ErrorState', () => {
  it('shows the title and a selectable error message', async () => {
    await render(<ErrorState error={new Error('boom')} />);
    expect(screen.getByText(en.errors.title)).toBeTruthy();
    expect(screen.getByText('boom').props.selectable).toBe(true);
  });

  it('uses a friendly message for network errors and the API detail for API errors', async () => {
    const { rerender } = await render(<ErrorState error={new NetworkError('x')} />);
    expect(screen.getByText(en.errors.network)).toBeTruthy();
    await rerender(<ErrorState error={new ApiError(404, 'Item not found', null)} />);
    expect(screen.getByText('Item not found')).toBeTruthy();
  });

  it('retries on press, and hides the button without a handler', async () => {
    const onRetry = jest.fn();
    const { rerender } = await render(<ErrorState error={new Error('x')} onRetry={onRetry} />);
    await fireEvent.press(screen.getByText(en.errors.retry));
    expect(onRetry).toHaveBeenCalledTimes(1);
    await rerender(<ErrorState error={new Error('x')} />);
    expect(screen.queryByText(en.errors.retry)).toBeNull();
  });

  it('announces itself to screen readers', async () => {
    await render(<ErrorState error={new Error('x')} />);
    expect(screen.getByText('x').props.accessibilityLiveRegion).toBe('polite');
  });
});

describe('PreviewState', () => {
  it('states why, then shows the sample as one labelled, non-interactive example', async () => {
    const onPress = jest.fn();
    await render(
      <PreviewState title="Not enough homes yet" description="Comparison unlocks later">
        <Button onPress={onPress}>
          <ButtonText>Sample action</ButtonText>
        </Button>
      </PreviewState>,
    );
    expect(screen.getByRole('header', { name: 'Not enough homes yet' })).toBeTruthy();
    expect(screen.getByText('Comparison unlocks later')).toBeTruthy();
    const sample = screen.getByTestId('preview-sample');
    expect(sample.props.accessibilityLabel).toBe(en.states.previewLabel);
    expect(sample.props.pointerEvents).toBe('none');
    expect(screen.getByText(en.states.previewBadge)).toBeTruthy();
  });
});

it('gives a bone the default height only when the caller sets none', async () => {
  const classOf = async (className?: string) =>
    (await render(<Bone className={className} />)).toJSON() as unknown as {
      props: { className: string };
    };
  expect((await classOf('w-10')).props.className).toContain('h-4');
  for (const own of ['size-12', 'h-2', 'flex-1 h-10']) {
    expect((await classOf(own)).props.className).not.toContain('h-4');
  }
});

describe('QueryState and StaleQueryBanner', () => {
  const okQuery = {
    isError: false,
    error: null,
    fetchStatus: 'idle' as const,
    refetch: jest.fn(),
    data: { ok: true },
    dataUpdatedAt: 1000,
  };

  it('supports multiple queries and calls combined onRetry when any errors', async () => {
    const refetch1 = jest.fn();
    const refetch2 = jest.fn();
    await render(
      <QueryState
        queries={[
          { isError: false, error: null, fetchStatus: 'fetching', refetch: refetch1 },
          { isError: true, error: new Error('boom'), fetchStatus: 'idle', refetch: refetch2 },
        ]}
        skeleton={<Bone />}
      />,
    );
    expect(screen.getByText('boom')).toBeTruthy();
    await fireEvent.press(screen.getByText(en.errors.retry));
    expect(refetch1).not.toHaveBeenCalled();
    expect(refetch2).toHaveBeenCalledTimes(1);
  });

  it('shows OfflineState when any query is paused without data', async () => {
    await render(
      <QueryState
        queries={[
          { isError: false, error: null, fetchStatus: 'fetching', refetch: jest.fn() },
          { isError: false, error: null, fetchStatus: 'paused', refetch: jest.fn() },
        ]}
        skeleton={<Bone />}
      />,
    );
    expect(screen.getByText(en.states.pausedTitle)).toBeTruthy();
  });

  it('detects pending state with isQueryPending', () => {
    expect(isQueryPending({ data: undefined, isError: false, fetchStatus: 'fetching' })).toBe(true);
    expect(isQueryPending({ data: undefined, isError: true, fetchStatus: 'idle' })).toBe(false);
    expect(isQueryPending({ data: undefined, isError: false, fetchStatus: 'paused' })).toBe(false);
    expect(isQueryPending({ data: 1, isError: false, fetchStatus: 'fetching' })).toBe(false);
  });

  it('renders StaleQueryBanner when paused with cached data', async () => {
    await render(
      <StaleQueryBanner
        queries={[okQuery, { ...okQuery, fetchStatus: 'paused', dataUpdatedAt: 1234 }]}
      />,
    );
    expect(screen.getByText(en.states.staleOffline)).toBeTruthy();
  });
});
