import { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor';

// Disable web workers to avoid worker loading issues
self.MonacoEnvironment = {
  getWorker() {
    return new Worker(URL.createObjectURL(new Blob([], { type: 'application/javascript' })));
  },
};

// Configure Monaco to use local instance
loader.config({ monaco });

// Pre-configure editor settings
loader.init().then((monacoInstance) => {
  // Define custom themes
  monacoInstance.editor.defineTheme('skill-twin-dark', {
    base: 'vs-dark',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#0a0a0a',
      'editor.foreground': '#e4e4e7',
    },
  });

  monacoInstance.editor.defineTheme('skill-twin-light', {
    base: 'vs',
    inherit: true,
    rules: [],
    colors: {
      'editor.background': '#ffffff',
      'editor.foreground': '#18181b',
    },
  });
});

export { loader, monaco };
