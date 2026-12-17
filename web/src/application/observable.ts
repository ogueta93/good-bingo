export type Listener<T> = (value: T) => void;
export type Unsubscribe = () => void;

export interface Observable<T> {
  readonly current: T;
  subscribe(listener: Listener<T>): Unsubscribe;
}

export class Store<T> implements Observable<T> {
  private readonly listeners = new Set<Listener<T>>();

  constructor(private value: T) {}

  get current(): T {
    return this.value;
  }

  set(value: T): void {
    if (Object.is(value, this.value)) {
      return;
    }
    this.value = value;
    for (const listener of [...this.listeners]) {
      listener(value);
    }
  }

  subscribe(listener: Listener<T>): Unsubscribe {
    this.listeners.add(listener);
    listener(this.value);
    return () => this.listeners.delete(listener);
  }
}
