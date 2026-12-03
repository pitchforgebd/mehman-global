import Script from "next/script";

import type { PublicSettings } from "@/content/contract";

/**
 * Third-party analytics tags — Phase 9a.
 *
 * `src/proxy.ts`'s CSP allow-list for these hosts is static and unconditional
 * (`publicCsp()` must stay a pure, database-free function, same as the rest
 * of that file) — what is conditional here is the `<script>` tag itself,
 * rendered only once the corresponding id is actually configured. An unused
 * host in an allow-list is not a vulnerability; a script tag with no id
 * behind it would just be dead weight on every page load.
 */
export function Analytics({ integrations }: { integrations: PublicSettings["integrations"] }) {
  return (
    <>
      {integrations.ga4Id ? (
        <>
          <Script
            src={`https://www.googletagmanager.com/gtag/js?id=${integrations.ga4Id}`}
            strategy="afterInteractive"
          />
          <Script id="ga4-init" strategy="afterInteractive">
            {`window.dataLayer = window.dataLayer || [];
              function gtag(){dataLayer.push(arguments);}
              gtag('js', new Date());
              gtag('config', '${integrations.ga4Id}');`}
          </Script>
        </>
      ) : null}

      {integrations.gtmId ? (
        <Script id="gtm-init" strategy="afterInteractive">
          {`(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});
            var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';
            j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
            })(window,document,'script','dataLayer','${integrations.gtmId}');`}
        </Script>
      ) : null}

      {integrations.metaPixelId ? (
        <Script id="meta-pixel-init" strategy="afterInteractive">
          {`!function(f,b,e,v,n,t,s)
            {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
            n.callMethod.apply(n,arguments):n.queue.push(arguments)};
            if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
            n.queue=[];t=b.createElement(e);t.async=!0;
            t.src=v;s=b.getElementsByTagName(e)[0];
            s.parentNode.insertBefore(t,s)}(window, document,'script',
            'https://connect.facebook.net/en_US/fbevents.js');
            fbq('init', '${integrations.metaPixelId}');
            fbq('track', 'PageView');`}
        </Script>
      ) : null}
    </>
  );
}
