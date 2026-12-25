const P = {
  home: 'M4 11.2 12 4.5l8 6.7V19a1.5 1.5 0 0 1-1.5 1.5H15v-5.2a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5.2H5.5A1.5 1.5 0 0 1 4 19z',
  quran: 'M12 6.6C10 5 7.3 4.5 4 4.7v13.1c3.3-.2 6 .3 8 1.9 2-1.6 4.7-2.1 8-1.9V4.7C16.7 4.5 14 5 12 6.6zM12 6.6v13.1',
  qibla: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.6 8.4l-2 5.2-5.2 2 2-5.2z',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4zM9 14.8a2.2 2.2 0 1 0 0 4.4 2.2 2.2 0 0 0 0-4.4z',
  pin: 'M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11zM12 7.7a2.3 2.3 0 1 0 0 4.6 2.3 2.3 0 0 0 0-4.6z',
  play: 'M8 5.5v13l10.5-6.5z', pause: 'M8.5 5.5v13M15.5 5.5v13', next: 'M6 6v12l8.5-6zM18 6v12', prev: 'M18 6v12l-8.5-6zM6 6v12',
  mark: 'M7 4.5h10a1 1 0 0 1 1 1V20l-6-4.2L6 20V5.5a1 1 0 0 1 1-1z', copy: 'M9 9h9.5a1 1 0 0 1 1 1v9.5a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1V10a1 1 0 0 1 1-1zM16 9V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3',
  search: 'M10.8 4a6.8 6.8 0 1 0 0 13.6 6.8 6.8 0 0 0 0-13.6zM15.8 15.8 20.5 20.5', right: 'M9.5 5.5 16 12l-6.5 6.5', left: 'M14.5 5.5 8 12l6.5 6.5',
  bell: 'M6.5 16.5V11a5.5 5.5 0 0 1 11 0v5.5l1.5 1.5H5zM10 20.5h4', belloff: 'M6.5 16.5V11c0-.9.2-1.7.6-2.5M10 5.8a5.5 5.5 0 0 1 7.5 5.2v3M16.5 18H5l1.5-1.5M10 20.5h4M4.5 4.5l15 15',
  close: 'M6.5 6.5l11 11M17.5 6.5l-11 11', check: 'M5 12.5l4.5 4.5L19 7.5', plus: 'M12 5v14M5 12h14', reset: 'M5 12a7 7 0 1 0 2.3-5.2M7.5 3.5v3.7h3.7', undo: 'M8.5 5 4.5 9l4 4M4.5 9H15a4.7 4.7 0 0 1 0 9.5h-3.5',
  trash: 'M5 7h14M9.5 7V4.5h5V7M7 7l.8 12.5h8.4L17 7', download: 'M12 4.5v10.5M7.5 11l4.5 4.5 4.5-4.5M5 19.5h14', sound: 'M5 9.5v5h3l4.5 3.7V5.8L8 9.5zM16 9a4.2 4.2 0 0 1 0 6M18.3 6.5a7.7 7.7 0 0 1 0 11', mute: 'M5 9.5v5h3l4.5 3.7V5.8L8 9.5zM16.5 9.7l4.6 4.6M21.1 9.7l-4.6 4.6',
  vibrate: 'M9 4.5h6a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H9a1 1 0 0 1-1-1v-13a1 1 0 0 1 1-1zM5 8.5v7M19 8.5v7', calendar: 'M5 6.5h14a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7.5a1 1 0 0 1 1-1zM4 11h16M8.5 4v4M15.5 4v4', text: 'M3.5 18 8 6.5h.6L13 18M5 14.2h6.5M14.5 18l3-7.5h.4l3 7.5M15.5 15.5h4.5', locate: 'M20 4 4 11l7 2 2 7z',
} as const
export type IconName = keyof typeof P | 'zikr'

export function Icon({ name, size = 24, fill }: { name: IconName; size?: number; fill?: boolean }) {
  const solid = fill || name === 'play'
  return (
    <svg className={name === 'left' || name === 'right' || name === 'undo' ? 'flip' : undefined} width={size} height={size} viewBox="0 0 24 24" fill={solid ? 'currentColor' : 'none'}
      stroke="currentColor" strokeWidth={name === 'pause' ? 3 : 1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {name === 'zikr' ? (
        <>
          {Array.from({ length: 9 }, (_, i) => {
            const a = (i * 34 + 124) * (Math.PI / 180)
            return <circle key={i} cx={12 + 7 * Math.cos(a)} cy={10 + 7 * Math.sin(a)} r="1.55" />
          })}
          <path d="M12 18v3.5M10.5 21.5h3" />
        </>
      ) : <path d={P[name]} />}
    </svg>
  )
}
