import { useState } from 'react'
import { asset, assetUrl } from '../infra/assets.ts'

/** Ilustrasi katalog dengan ukuran tetap dan jalur coba lagi. */
export function Picture({ id, alt = '', className, eager }: { id: string; alt?: string; className?: string; eager?: boolean }) {
  const a = asset(id)
  const [attempt, setAttempt] = useState(0)
  const [failed, setFailed] = useState(false)
  if (failed) return <span className="asset-failed" role="img" aria-label={a.description}><span>{a.description}</span><button type="button" className="button quiet" onClick={() => { setAttempt((n) => n + 1); setFailed(false) }}>Coba muat gambar lagi</button></span>
  const url = assetUrl(id)
  return <img className={className} src={attempt && !url.startsWith('blob:') ? `${url}?coba=${attempt}` : url} alt={alt} width={a.width} height={a.height} loading={eager ? 'eager' : 'lazy'} decoding="async" onError={() => setFailed(true)} />
}
