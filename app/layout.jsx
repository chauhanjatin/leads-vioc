import Script from "next/script";
import { assetUrl } from "@/lib/api";
import "./globals.css";

export const metadata = {
  title: "VIOC Fertility & Oncology Care Center",
  description:
    "A guided approach with best technology & experience to take you to parenthood",
  other: {
    "business-profile-verification":
      "SDvKKHJ1K_TnHphverUj_AfRaVdILbvs75QjrM2Nz-I",
    "p:domain_verify": "8381fe5937003904061b37d85e6cb7be",
  },
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="icon" href={assetUrl("/vioc-logo.svg")} />
      </head>
      <body suppressHydrationWarning>
        {children}
        <Script id="facebook-pixel" strategy="afterInteractive">
          {`
            !function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '927956820180972');
            fbq('track', 'PageView');
          `}
        </Script>
        <noscript>
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            alt=""
            src="https://www.facebook.com/tr?id=927956820180972&ev=PageView&noscript=1"
          />
        </noscript>
      </body>
    </html>
  );
}
