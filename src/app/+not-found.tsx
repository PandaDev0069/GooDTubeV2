import { Redirect } from 'expo-router';

/**
 * Any unknown app link (for example `goodtube:///watch`) goes to the Watch tab, where the access
 * gate decides what is shown. Link paths are never handed to the WebView.
 */
export default function NotFound() {
  return <Redirect href="/" />;
}
