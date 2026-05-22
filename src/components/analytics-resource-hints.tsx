type Props = {
  gtmId?: string;
  googleAdsTagId?: string;
};

/** Early connection to tag hosts without blocking first paint (scripts still load afterInteractive). */
export function AnalyticsResourceHints({ gtmId = "", googleAdsTagId = "" }: Props) {
  if (!gtmId && !googleAdsTagId) return null;
  return (
    <>
      <link rel="preconnect" href="https://www.googletagmanager.com" />
      <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
      {googleAdsTagId ? (
        <>
          <link rel="preconnect" href="https://www.google.com" />
          <link rel="dns-prefetch" href="https://www.google.com" />
        </>
      ) : null}
    </>
  );
}
