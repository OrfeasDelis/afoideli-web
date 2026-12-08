// Not found at the password page's addresses, which the site serves only while SITE_PASSWORD is set
// (app/[locale]/login/page.tsx): the site's own Not found page, which the layout beside this file draws inside the
// site's frame, as at any address the site does not serve.
export { default, generateMetadata } from "@/app/[locale]/(site)/not-found";
