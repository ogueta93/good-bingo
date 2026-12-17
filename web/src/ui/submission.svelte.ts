import { failureOf, type Failure } from '../application/failure';

export class Submission {
  busy = $state(false);
  failure = $state<Failure | null>(null);

  async run(action: () => Promise<void>): Promise<void> {
    if (this.busy) {
      return;
    }
    this.busy = true;
    this.failure = null;
    try {
      await action();
    } catch (error) {
      this.failure = failureOf(error);
    } finally {
      this.busy = false;
    }
  }
}
