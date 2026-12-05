'use client'

import { useState } from 'react'
import { videoPosterSrc } from '@/lib/videoPreview'

interface VideoPosterProps {
  videoFile: string
  className?: string
}

/** Renders nothing if the poster is missing, so the dark frame behind it shows instead. */
export default function VideoPoster({ videoFile, className }: VideoPosterProps) {
  const [missing, setMissing] = useState(false)
  if (missing) return null

  return (
    <img
      src={videoPosterSrc(videoFile)}
      alt=""
      loading="lazy"
      decoding="async"
      className={className}
      onError={() => setMissing(true)}
    />
  )
}
