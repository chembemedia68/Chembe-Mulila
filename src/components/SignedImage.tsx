import React, { useEffect, useState } from 'react';
import { getSignedFileUrl, isStoragePath } from '../utils/supabaseStorage';

interface SignedImageProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  fallbackSrc?: string;
}

/**
 * Renders an <img> that automatically resolves private Supabase Storage paths
 * into signed URLs while passing static/external URLs through unchanged.
 */
export const SignedImage: React.FC<SignedImageProps> = ({
  src,
  fallbackSrc = '',
  alt,
  ...rest
}) => {
  const [resolvedSrc, setResolvedSrc] = useState<string>(
    isStoragePath(src) ? fallbackSrc : src
  );

  useEffect(() => {
    let active = true;
    if (!isStoragePath(src)) {
      setResolvedSrc(src);
      return;
    }

    getSignedFileUrl(src)
      .then((signedUrl) => {
        if (active) setResolvedSrc(signedUrl);
      })
      .catch(() => {
        if (active) setResolvedSrc(fallbackSrc);
      });

    return () => {
      active = false;
    };
  }, [src, fallbackSrc]);

  if (!resolvedSrc) return null;

  return <img src={resolvedSrc} alt={alt} {...rest} />;
};
