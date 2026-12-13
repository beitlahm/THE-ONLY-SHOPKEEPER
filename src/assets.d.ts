// Let TypeScript import sound files: Vite turns them into URLs.
declare module '*.mp3' {
  const url: string;
  export default url;
}
