import { buildNavigateScript } from '@/features/browser/navigation/navigateScript';

function run(script: string, page: { protocol: string; hostname: string }) {
  const assign = jest.fn();
  // The script reads only the global `location`; a stand-in records the navigation.
  new Function('location', script)({ ...page, assign });
  return assign;
}

describe('navigate script', () => {
  const target = 'https://www.youtube.com/redirect?q=https%3A%2F%2Fshop.example%2F&v=1';

  it('navigates an approved YouTube page to the exact URL', () => {
    const assign = run(buildNavigateScript(target), {
      protocol: 'https:',
      hostname: 'm.youtube.com',
    });
    expect(assign).toHaveBeenCalledWith(target);
  });

  it('does nothing on sign-in or other pages', () => {
    for (const page of [
      { protocol: 'https:', hostname: 'accounts.google.com' },
      { protocol: 'https:', hostname: 'm.youtube.com.evil.example' },
      { protocol: 'http:', hostname: 'm.youtube.com' },
      { protocol: 'about:', hostname: '' },
    ]) {
      expect(run(buildNavigateScript(target), page)).not.toHaveBeenCalled();
    }
  });

  it('embeds the URL as data, not code', () => {
    const tricky = "https://m.youtube.com/watch?v=a');alert(1);('";
    const assign = run(buildNavigateScript(tricky), {
      protocol: 'https:',
      hostname: 'm.youtube.com',
    });
    expect(assign).toHaveBeenCalledWith(tricky);
  });
});
