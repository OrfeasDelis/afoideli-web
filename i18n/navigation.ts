import { createNavigation } from "next-intl/navigation";
import { routing } from "./routing";

// Only the pathname hook (the path without its language prefix) is exported: every address is built
// by lib/content/routes.ts, and components link with plain next/link.
export const { usePathname } = createNavigation(routing);
