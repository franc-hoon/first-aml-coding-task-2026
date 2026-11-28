import { describe, expect, it } from 'vitest';
import { ApiError } from '../../api/http';
import { describeSaveError } from './errors';

describe('describeSaveError', () => {
  it('classifies a 404', () => {
    expect(
      describeSaveError(new ApiError('http', 'Not found', 404)),
    ).toEqual({
      kind: 'notFound',
      message: 'This horse no longer exists.',
    });
  });

  it('uses normalised validation messages', () => {
    expect(
      describeSaveError(new ApiError('http', 'Must provide a name', 400)),
    ).toEqual({
      kind: 'validation',
      message: 'Must provide a name',
    });
  });

  it('classifies 500 responses', () => {
    expect(
      describeSaveError(new ApiError('http', 'Server error', 500)),
    ).toEqual({
      kind: 'server',
      message: "Something went wrong. Your changes weren't saved.",
    });
  });

  it.each(['timeout', 'network'] as const)(
    'classifies %s as ambiguous',
    (kind) => {
      expect(describeSaveError(new ApiError(kind, 'Unavailable'))).toEqual({
        kind: 'ambiguous',
        message:
          "We couldn't confirm this was saved. Check the list before trying again.",
      });
    },
  );

  it('classifies unknown errors as unknown', () => {
    expect(describeSaveError(new Error('unexpected'))).toEqual({
      kind: 'unknown',
      message: "Something went wrong. Your changes weren't saved.",
    });
  });
});
