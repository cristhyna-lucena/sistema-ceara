'use client';
import { useEffect, useState } from 'react';
import { api } from './api';
export function useResource<T = any>(path: string, enabled = true) {
 const [data, setData] = useState<T | null>(null); const [error, setError] = useState(''); const [revision, setRevision] = useState(0);
 useEffect(() => { if (!enabled) return; let current = true; setError(''); api<T>(path).then(value => { if (current) setData(value); }).catch(e => { if (current) setError(e.message); }); return () => { current = false; }; }, [path, enabled, revision]);
 return { data, setData, error, reload: () => setRevision(v => v + 1) };
}
