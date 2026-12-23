/**
 * Utility icons for the Parent Control Center: solid geometric shapes on a 32 unit grid,
 * coloured by the text around them. The game marks repeat the main object of each hub card,
 * because a parent who only knows a game by its picture has to find it by name here.
 */
const svg = (body: string): string =>
  `<svg viewBox="0 0 32 32" fill="currentColor" aria-hidden="true">${body}</svg>`;

export const PARENT_ICONS = {
  close: svg(
    '<path d="M8.1 5.3 16 13.2l7.9-7.9 2.8 2.8-7.9 7.9 7.9 7.9-2.8 2.8-7.9-7.9-7.9 7.9-2.8-2.8 7.9-7.9-7.9-7.9z"/>'
  ),
  back: svg('<path d="m20.5 5 2.8 2.8-8.2 8.2 8.2 8.2-2.8 2.8-11-11z"/>'),
  open: svg('<path d="M11.5 5 8.7 7.8l8.2 8.2-8.2 8.2 2.8 2.8 11-11z"/>'),
  check: svg('<path d="M13 25.6 4.4 17l2.9-2.9 5.7 5.7L24.7 8.1l2.9 2.9z"/>'),
  share: svg(
    '<path d="m16 2 6.2 6.2-2.1 2.1-2.6-2.6V20h-3V7.7l-2.6 2.6-2.1-2.1z"/><path d="M5 13h6v3H8v11h16V16h-3v-3h6v17H5z"/>'
  ),
  general: svg(
    '<path d="M3 9h26v3H3zM3 20h26v3H3z"/><circle cx="21" cy="10.5" r="5"/><circle cx="11" cy="21.5" r="5"/>'
  ),
} as const;

const GAME_MARKS: Readonly<Record<string, string>> = {
  'snake-journey': svg(
    '<path d="M4 26.5h15.5a5.2 5.2 0 0 0 0-10.4h-7a4.8 4.8 0 0 1 0-9.6H22" fill="none" stroke="currentColor" stroke-width="5"/><path fill-rule="evenodd" d="M23.5 1.5a5 5 0 1 1 0 10 5 5 0 0 1 0-10zm1.2 2.6a1.5 1.5 0 1 0 0 3 1.5 1.5 0 0 0 0-3z"/>'
  ),
  'star-pop': svg(
    '<path fill-rule="evenodd" d="M16 1.5c4.6 3.7 7 8.4 7 13.5v7H9v-7c0-5.1 2.4-9.8 7-13.500zM16 9.500a3 3 0 1 0 0 6 3 3 0 0 0 0-6z"/><path d="M7 16v10.500H2.500V21zM25 16v10.500h4.500V21zM11.5 24h9L16 31z"/>'
  ),
  'bouncy-roll': svg(
    '<path fill-rule="evenodd" d="M13 2a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zm-3.5 3.5 7 10 2-1.5-7-10z"/><path d="M2 20.5 30 27v3H2z"/>'
  ),
  'tiny-turbo': svg(
    '<path fill-rule="evenodd" d="M2 17.5 6 16l4.5-8h10L26 16l4 1.500V24h-3.200a4.8 4.8 0 0 0-9.6 0h-2.400a4.8 4.8 0 0 0-9.6 0H2zM12.2 10.5 9.5 15.500h5v-5zm4.8 0v5h6l-3.6-5z"/><circle cx="10" cy="24.5" r="3.3"/><circle cx="22" cy="24.5" r="3.3"/>'
  ),
  'tank-royale': svg(
    '<path d="M8 7h9v1.500h13v3.500H17v2H8z"/><path d="M4 15.500h20l3 4H1.500z"/><path fill-rule="evenodd" d="M6 21h17a4.5 4.5 0 0 1 0 9H6a4.5 4.5 0 0 1 0-9zm.5 2.800a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.400zm8 0a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.400zm8 0a1.7 1.7 0 1 0 0 3.4 1.7 1.7 0 0 0 0-3.400z"/>'
  ),
  'brick-blitz': svg(
    '<path d="M2 3h13v5.500H2zM17 3h13v5.500H17zM2 10.500h6v5.500H2zM10 10.500h12v5.500H10z"/><circle cx="21" cy="21.5" r="2.8"/><path d="M7 26.500h18V30H7z"/>'
  ),
  'jelly-blocks': svg(
    '<rect x="5" y="2" width="8.5" height="8.5" rx="2"/><rect x="5" y="12" width="8.5" height="8.5" rx="2"/><rect x="5" y="22" width="8.5" height="8.5" rx="2"/><rect x="15" y="22" width="8.5" height="8.5" rx="2"/>'
  ),
  'math-play': svg(
    '<path d="M7.5 3h4.500v5h5v4.500h-5v5H7.500v-5h-5V8h5zM16 19h14v4H16zM16 25.500h14v4H16z"/>'
  ),
  'maze-tales': svg(
    '<path d="M4 30V4h24v24H12V12h8.500v9" fill="none" stroke="currentColor" stroke-width="3.5"/>'
  ),
  'logic-land': svg(
    '<path d="m16 1.5 7.5 13h-15z"/><circle cx="8.5" cy="23.5" r="6.5"/><path d="M18 17.500h12v12H18z"/>'
  ),
  'pixel-pals': svg(
    '<path d="M6 4h8v4h4V4h8v4h4v8h-4v4h-4v4h-4v4h-4v-4h-4v-4H6v-4H2V8h4z"/>'
  ),
  'magic-trace': svg(
    '<path d="M22 2.5 28.5 9l-3 3L19 5.500zM17.5 7l6.5 6.5-11.5 11.500L4 27l2-8.500z"/><path d="M14 27.500h4V30h-4zM20 27.500h4V30h-4zM26 27.500h4V30h-4z"/>'
  ),
  'pet-pals': svg(
    '<ellipse cx="5.5" cy="14" rx="3.3" ry="4.2"/><ellipse cx="12" cy="7" rx="3.5" ry="4.5"/><ellipse cx="20" cy="7" rx="3.5" ry="4.5"/><ellipse cx="26.5" cy="14" rx="3.3" ry="4.2"/><path d="M16 14.500c4.8 0 8.7 4.6 8.7 9 0 3-2.1 4.7-4.5 4.7-1.7 0-2.7-.7-4.2-.7s-2.5.7-4.2.7c-2.4 0-4.5-1.7-4.5-4.7 0-4.4 3.9-9 8.7-9z"/>'
  ),
  'discovery-world': svg(
    '<circle cx="16" cy="16" r="8.5"/><ellipse cx="16" cy="16" rx="14.5" ry="4.5" transform="rotate(-24 16 16)" fill="none" stroke="currentColor" stroke-width="2.5"/>'
  ),
};

/** Empty for a game added later without a mark; its name still identifies it. */
export function renderGameMark(gameId: string): string {
  return GAME_MARKS[gameId] ?? '';
}
