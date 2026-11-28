import { ApiError } from '../../api/http';

export type SaveErrorKind =
  | 'validation'
  | 'server'
  | 'ambiguous'
  | 'notFound'
  | 'unknown';

export interface SaveErrorDescription {
  kind: SaveErrorKind;
  message: string;
}

export function describeSaveError(error: unknown): SaveErrorDescription {
  if (error instanceof ApiError) {
    if (error.kind === 'http') {
      if (error.status === 404) {
        return {
          kind: 'notFound',
          message: 'This horse no longer exists.',
        };
      }
      if (error.status !== undefined && error.status >= 400 && error.status < 500) {
        return {
          kind: 'validation',
          message: error.message,
        };
      }
      if (error.status !== undefined && error.status >= 500) {
        return {
          kind: 'server',
          message: "Something went wrong. Your changes weren't saved.",
        };
      }
    }

    if (error.kind === 'timeout' || error.kind === 'network') {
      return {
        kind: 'ambiguous',
        message:
          "We couldn't confirm this was saved. Check the list before trying again.",
      };
    }
  }

  return {
    kind: 'unknown',
    message: "Something went wrong. Your changes weren't saved.",
  };
}
