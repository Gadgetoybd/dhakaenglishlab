import Script from "next/script";

type Props = {
  /** Google Ads / gtag ID, e.g. AW-11303199437 (validated before render). */
  tagId: string;
};

/**
 * Google tag (gtag.js) for Google Ads conversion measurement.
 * @see https://support.google.com/google-ads/answer/7548399
 */
export function GoogleAdsTag({ tagId }: Props) {
  if (!tagId) return null;

  return (
    <>
      <Script
        id="google-ads-gtag-js"
        src={`https://www.googletagmanager.com/gtag/js?id=${tagId}`}
        strategy="afterInteractive"
      />
      <Script id="google-ads-gtag-config" strategy="afterInteractive">
        {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());
          gtag('config', '${tagId}');
        `}
      </Script>
    </>
  );
}
