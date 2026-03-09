declare module 'stream-chain' {
  export function chain(stages: unknown[]): {
    on(event: 'data', listener: (chunk: { value: unknown }) => void): void;
    on(event: 'end', listener: () => void): void;
    on(event: 'error', listener: (error: unknown) => void): void;
  };
}

declare module 'stream-json' {
  export function parser(): unknown;
}

declare module 'stream-json/streamers/StreamArray.js' {
  export function streamArray(): unknown;
}
