// Which address is Home, for the header's variant: the transparent header lies over Home's opener photograph, the sticky
// one stands on every other page (FrameNav reads it).

/** The addresses at which Home is served: the root, the rewrite the middleware makes of it, and English Home. */
const HOME_PATHS: readonly string[] = ["/", "/el", "/en"];

/** Whether the path is Home: the page whose opener photograph the header lies over. */
export function isHomePath(pathname: string): boolean {
  return HOME_PATHS.includes(pathname);
}
