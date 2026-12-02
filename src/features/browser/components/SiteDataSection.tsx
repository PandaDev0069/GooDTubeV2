import { useState } from 'react';
import { Alert, Text } from 'react-native';

import { ActionButton, BodyText, Section } from '@/shared/components/ui';
import { usePalette } from '@/shared/theme/usePalette';

import { useBrowserSession } from '../session/browserSession';
import { createSiteDataService, type SiteDataService } from '../session/siteData';

const SIGN_OUT_ON_WEBSITE = 'To sign out, use the website: You → Switch account → Sign out.';

let defaultService: SiteDataService | null = null;
function getDefaultService(): SiteDataService {
  defaultService ??= createSiteDataService();
  return defaultService;
}

/**
 * Settings section for Y04 "clear site data". Separate confirmation from usage clearing. Success
 * is reported only after the platform call finished; where the build cannot clear website data,
 * the section says so instead of offering an incomplete reset.
 */
export function SiteDataSection({ service }: { readonly service?: SiteDataService }) {
  const palette = usePalette();
  const siteData = service ?? getDefaultService();
  const notifySiteDataCleared = useBrowserSession((state) => state.notifySiteDataCleared);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ readonly error: boolean; readonly text: string } | null>(
    null,
  );

  const clear = async () => {
    setBusy(true);
    setMessage(null);
    const result = await siteData.clearAll();
    setBusy(false);
    if (result.ok) {
      notifySiteDataCleared();
      setMessage({
        error: false,
        text: 'Website data cleared. The Watch page was restarted, signed out.',
      });
    } else {
      setMessage({
        error: true,
        text: `Website data could not be cleared. ${SIGN_OUT_ON_WEBSITE}`,
      });
    }
  };

  const confirm = () => {
    Alert.alert(
      'Clear website data?',
      'This signs you out in GooDTube and deletes the cookies, website storage and cache of its browser. Your Google account and other browsers are not affected. Limits and usage are kept.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Clear website data', style: 'destructive', onPress: () => void clear() },
      ],
    );
  };

  if (!siteData.available) {
    return (
      <Section title="Website data">
        <BodyText secondary>
          Clearing website data is not available here. It needs the GooDTube development build on
          Android with an up-to-date Android System WebView. {SIGN_OUT_ON_WEBSITE}
        </BodyText>
      </Section>
    );
  }

  return (
    <Section
      title="Website data"
      footer="Deletes the cookies, website storage and cache of GooDTube's browser."
    >
      <ActionButton
        label="Clear website data and sign out"
        destructive
        busy={busy}
        onPress={confirm}
      />
      {message === null ? null : (
        <Text
          accessibilityLiveRegion="polite"
          accessibilityRole={message.error ? 'alert' : 'text'}
          style={{
            color: message.error ? palette.danger : palette.textSecondary,
            fontSize: 14,
            paddingBottom: 10,
          }}
        >
          {message.text}
        </Text>
      )}
    </Section>
  );
}
