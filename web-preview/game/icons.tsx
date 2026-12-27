const paths = {
  settings:'M3 7h4m5 0h9M3 17h9m5 0h4M12 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0ZM17 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z',
  cycle:'m2 10 10-6 10 6-10 6zM2 15l10 6 10-6',
  in:'M4 12h16M12 4v16', out:'M4 12h16',
  restart:'M3 4v6h6M3 10a9 9 0 1 1 2 8',
  play:'m7 4 12 8-12 8z', pause:'M8 5v14M16 5v14',
  next:'m5 5 11 7-11 7zM19 5v14',
  book:'M12 6C9 4 6 4 2 4v14c4 0 7 0 10 2 3-2 6-2 10-2V4c-4 0-7 0-10 2v14',
  mouse:'M12 2a7 7 0 0 0-7 7v6a7 7 0 0 0 14 0V9a7 7 0 0 0-7-7ZM12 6v4',
  users:'M10 6a3 3 0 1 1-6 0 3 3 0 1 1 6 0ZM1 19v-2a6 6 0 0 1 12 0v2m2-16a3 3 0 1 1 0 6m1 3a6 6 0 0 1 6 6v1',
  fast:'m2 5 9 7-9 7zM13 5l9 7-9 7z',
}
export type IconName=keyof typeof paths
export function Icon({name}:{name:IconName}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
    <path d={paths[name]}/>
  </svg>
}
export function Crest() {
  return <svg className="crest" viewBox="0 0 64 72" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
    <path d="M32 1v18m-7-11h14M4 18l8 26 20 18 20-18 8-26-14 9-14-12-14 12z"/>
    <path d="m9 26 10 7 13-12 13 12 10-7-9 16-14 11-14-11zM13 50l19 19 19-19"/>
    <path fill="currentColor" d="m32 27 6 10-6 10-6-10zM3 12l3 3-3 3-3-3zM61 12l3 3-3 3-3-3z"/>
  </svg>
}
