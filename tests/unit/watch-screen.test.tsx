import { render, screen } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import WatchScreen from '@/app/index';

describe('WatchScreen (M0 shell)', () => {
  it('renders the placeholder heading without loading remote content', async () => {
    await render(
      <SafeAreaProvider
        initialMetrics={{
          frame: { x: 0, y: 0, width: 390, height: 844 },
          insets: { top: 47, left: 0, right: 0, bottom: 34 },
        }}
      >
        <WatchScreen />
      </SafeAreaProvider>,
    );
    expect(screen.getByRole('header', { name: 'GooDTube' })).toBeOnTheScreen();
    expect(screen.getByText(/browser is not implemented yet/i)).toBeOnTheScreen();
  });
});
