import "./style.css";
import d from "../data/portfolio.json";
const url =
  (process.env.NEXT_PUBLIC_ORIGIN || "http://localhost:3000") +
  (process.env.NEXT_PUBLIC_BASE_PATH || "") +
  "/";
const domain = process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN;
export const metadata = {
  title: d.name + " | " + d.headline,
  description: d.summary,
  alternates: { canonical: url },
  icons: { icon: (process.env.NEXT_PUBLIC_BASE_PATH || "") + "/mark.svg" },
  twitter: {
    card: "summary_large_image",
    title: d.name + " | " + d.headline,
    description: d.summary,
    images: [url + "share.png"],
  },
  openGraph: {
    type: "website",
    title: d.name + " | " + d.headline,
    description: d.summary,
    url,
    images: [url + "share.png"],
  },
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link
          rel="preload"
          href={(process.env.NEXT_PUBLIC_BASE_PATH || "") + "/manrope.woff2"}
          as="font"
          type="font/woff2"
          crossOrigin="anonymous"
        />
        <style>{`@font-face{font-family:"Manrope Variable";font-style:normal;font-weight:200 800;font-display:swap;src:url("${process.env.NEXT_PUBLIC_BASE_PATH || ""}/manrope.woff2") format("woff2")}`}</style>
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "document.documentElement.dataset.mode=localStorage.mode||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')",
          }}
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify({
              "@context": "https://schema.org",
              "@type": "Person",
              name: d.name,
              jobTitle: d.headline,
              image: url + d.profile.slice(1),
              email: d.contact.email,
              telephone: d.contact.phone,
              url,
              sameAs: [d.contact.GitHub, d.contact.LinkedIn],
              knowsAbout: Object.values(d.skills).flat(),
            }).replace(/</g, "\\u003c"),
          }}
        />
        {domain && (
          <script
            defer
            data-domain={domain}
            src="https://plausible.io/js/script.js"
          />
        )}
        {children}
      </body>
    </html>
  );
}
