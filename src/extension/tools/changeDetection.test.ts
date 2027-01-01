import { readFileSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExtensionContext } from 'vscode';
import { getDefaultConfig, writeToFile } from '../../core';
import { detectConfigChanges } from './changeDetection';

const config = { ...getDefaultConfig(), activeIconPack: 'remix' };

vi.mock('node:fs', async (importOriginal) => ({
  ...(await importOriginal<typeof import('node:fs')>()),
  readFileSync: vi.fn(),
}));

vi.mock('../shared/config', () => ({
  getCurrentConfig: () => config,
}));

vi.mock('../../core', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../core')>()),
  applyConfigToIcons: vi.fn(),
  renameIconFiles: vi.fn(),
  clearCloneFolder: vi.fn(),
  customClonesIcons: vi.fn(async (manifest) => manifest),
  writeToFile: vi.fn(),
}));

// the stored config already matches the current one, as after a reinstall
const context = {
  extension: { packageJSON: { version: '1.0.0' } },
  globalState: {
    get: () => ({ version: '1.0.0', config }),
    update: vi.fn(),
  },
} as unknown as ExtensionContext;

describe('detectConfigChanges on activation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('should regenerate the manifest if it is the shipped default', async () => {
    vi.mocked(readFileSync).mockReturnValue('{}');

    await detectConfigChanges(undefined, context);

    expect(writeToFile).toHaveBeenCalledOnce();
    const content = vi.mocked(writeToFile).mock.calls[0][1] as string;
    expect(JSON.parse(content).isGenerated).toBe(true);
  });

  it('should not regenerate an already generated manifest', async () => {
    vi.mocked(readFileSync).mockReturnValue('{"isGenerated":true}');

    await detectConfigChanges(undefined, context);

    expect(writeToFile).not.toHaveBeenCalled();
  });
});
