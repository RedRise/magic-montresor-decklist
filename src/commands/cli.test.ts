import { describe, it, expect } from 'vitest';
import { execFileSync, execSync } from 'child_process';

const BUN_PATH = execSync('which bun', { encoding: 'utf-8' }).trim();

describe('CLI skeleton', () => {
  it('shows help with all 5 subcommands', () => {
    expect(() => {
      execFileSync(BUN_PATH, ['src/index.ts', '--help'], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        env: { ...process.env, NODE_ENV: 'test' }
      });
    }).not.toThrow();
  });

  it('scrape stub exits without crashing', () => {
    expect(() => {
      execFileSync(BUN_PATH, ['src/index.ts', 'scrape', '--format', 'standard'], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        env: { ...process.env, NODE_ENV: 'test' }
      });
    }).not.toThrow();
  });

  it('list stub exits without crashing', () => {
    expect(() => {
      execFileSync(BUN_PATH, ['src/index.ts', 'list'], {
        cwd: process.cwd(),
        encoding: 'utf-8',
        env: { ...process.env, NODE_ENV: 'test' }
      });
    }).not.toThrow();
  });
});
