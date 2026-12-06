'use client';

import { useEffect } from 'react';
import { markAsRead } from './readingProgress';

/** このページを開いたことを既読として記録する */
export function MarkRead({ slug }: { slug: string }) {
  useEffect(() => {
    markAsRead(slug);
  }, [slug]);

  return null;
}
