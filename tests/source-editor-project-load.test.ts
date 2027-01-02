import type {SourceEditorOptions} from '@kubohiroya/turbowarp-extension-data-editor/schema';
import {expect, it, vi} from 'vitest';
import {registerBlockEditors} from '@kubohiroya/turbowarp-extension-data-editor';
const registerSourceEditors = (scratch: unknown, definitions: readonly SourceEditorOptions[]) =>
  registerBlockEditors(scratch, (scratch as {vm?: {runtime?: unknown}}).vm?.runtime, {sourceEditors: () => definitions})?.dispose ?? (() => {});

it('does not fail the project load when the editors cannot be registered again', () => {
  const listeners = new Map<string, Set<() => void>>();
  const runtime = {
    on: (event: string, listener: () => void) => {listeners.set(event, (listeners.get(event) ?? new Set<() => void>()).add(listener));},
    off: (event: string, listener: () => void) => {listeners.get(event)?.delete(listener);}
  };
  const emit = (event: string) => {for (const listener of [...listeners.get(event) ?? []]) listener();};
  let refuse = false;
  const registerSourceEditor = vi.fn(() => {if (refuse) throw new Error('refused');return () => {};});
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});
  try {
    const dispose = registerSourceEditors({gui: {blockEditors: {apiVersion: 1, registerSourceEditor}}, vm: {runtime}}, [{} as never]);
    emit('RUNTIME_DISPOSED');refuse = true;
    expect(() => emit('PROJECT_LOADED')).not.toThrow();expect(error).toHaveBeenCalledTimes(1);
    refuse = false;registerSourceEditor.mockClear();emit('PROJECT_LOADED');
    expect(registerSourceEditor).toHaveBeenCalledTimes(1);
    dispose();
  } finally {error.mockRestore();}
});
