import type { ErrorCode } from '../lib/protocol/ErrorCode';

export type Failure =
  | { readonly kind: 'server'; readonly code: ErrorCode }
  | { readonly kind: 'connection' }
  | { readonly kind: 'input' };

export class FailureError extends Error {
  constructor(readonly failure: Failure) {
    super(failure.kind === 'server' ? failure.code : failure.kind);
    this.name = 'FailureError';
  }
}

export class InvalidInputError extends FailureError {
  constructor() {
    super({ kind: 'input' });
  }
}

export function serverFailure(code: ErrorCode): FailureError {
  return new FailureError({ kind: 'server', code });
}

export function connectionFailure(): FailureError {
  return new FailureError({ kind: 'connection' });
}

export function failureOf(error: unknown): Failure {
  return error instanceof FailureError ? error.failure : { kind: 'connection' };
}
