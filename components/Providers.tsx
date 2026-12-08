'use client';

import React from 'react';
import { MeshProvider } from './MeshContext';

export function Providers({ children }: { children: React.ReactNode }) {
  return <MeshProvider>{children}</MeshProvider>;
}
