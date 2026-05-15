import type { SiteContent } from "@/lib/types";

type SiteFooterProps = {
  footer: SiteContent["footer"];
  whatsappNumber: string;
  mapQuickLinkHref?: (href: string) => string;
};

export default function SiteFooter({
  footer,
  whatsappNumber,
  mapQuickLinkHref,
}: SiteFooterProps) {
  return (
    <>
      <footer className="footer">
        <div className="container footer-grid">
          <div>
            <h3>{footer.brandName}</h3>
            <p>{footer.about}</p>
          </div>
          <div>
            <h4>Quick Links</h4>
            <ul>
              {footer.quickLinks.map((item) => (
                <li key={item.label}>
                  <a href={mapQuickLinkHref ? mapQuickLinkHref(item.href) : item.href}>
                    {item.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h4>Social</h4>
            <ul>
              {footer.socialLinks.map((item) => {
                const isExternal = /^https?:\/\//i.test(item.href);
                return (
                  <li key={item.label}>
                    <a
                      href={item.href}
                      {...(isExternal ? { target: "_blank", rel: "noopener noreferrer" } : {})}
                    >
                      {item.label}
                    </a>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </footer>

      <a
        href={`https://wa.me/${whatsappNumber}`}
        className="whatsapp-btn"
        aria-label="Chat on WhatsApp"
        target="_blank"
        rel="noopener noreferrer"
      >
        WhatsApp
      </a>
    </>
  );
}
