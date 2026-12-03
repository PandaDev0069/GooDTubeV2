import type { BrowserError } from '../state/loadErrors';

export interface ErrorCopy {
  readonly title: string;
  readonly message: string;
}

/** User-facing text for a browser error. Never includes the failing URL. */
export function errorCopy(error: BrowserError): ErrorCopy {
  switch (error.kind) {
    case 'network':
      return {
        title: "Can't connect",
        message: 'Check your internet connection, then try again.',
      };
    case 'timeout':
      return {
        title: 'The page took too long',
        message: 'The connection is slow or interrupted. Try again.',
      };
    case 'secure-connection':
      return {
        title: 'Secure connection failed',
        message:
          'A secure connection to the website could not be established. The page was not loaded. Check the network (for example a sign-in page of public Wi-Fi) and try again.',
      };
    case 'http':
      return {
        title: 'The website returned an error',
        message:
          error.status === undefined
            ? 'Try again in a moment.'
            : `The server responded with HTTP ${error.status}. Try again in a moment.`,
      };
    case 'renderer':
      return {
        title: 'The page stopped unexpectedly',
        message: 'Try again to reload the page.',
      };
    case 'unknown':
      return {
        title: "The page couldn't be loaded",
        message: 'Try again, or go back to the home page.',
      };
  }
}
