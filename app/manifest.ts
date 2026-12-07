import type { MetadataRoute } from 'next'
export default function manifest(): MetadataRoute.Manifest {
  return { name: 'Martin Live', short_name: 'Martin', description: 'Tu espacio privado para hablar con Martin.', start_url: '/', display: 'standalone', background_color: '#141b1c', theme_color: '#141b1c', icons: [{ src: '/icon.svg', sizes: 'any', type: 'image/svg+xml' }, { src: '/apple-icon.png', sizes: '180x180', type: 'image/png' }] }
}
