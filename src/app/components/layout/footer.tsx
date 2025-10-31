import Link from "next/link";
import PaymentMethods from "./paymentMethods";
import SocialLinks from "./socialLinks";
import SiteInfo from "./siteInfo";
import Image from "next/image";
import { fetchMenuBySlug } from "@/graphql/queries/getMenuBySlug";

// Define types for footer sections and menu items
type FooterChild = {
  id: string;
  name: string;
  href: string;
  metadata?: Array<{
    key: string;
    value: string;
  }>;
};

type FooterSection = {
  id: string;
  name: string;
  children: FooterChild[];
};

const SectionTitle = ({ children }: { children: React.ReactNode }) => (
  <span
    style={{ color: "var(--color-primary-600)" }}
    className="font-semibold text-lg text-center md:text-left lg:text-right"
  >
    {children}
  </span>
);

// ---------- STATIC SECTIONS ----------
const STATIC_SECTIONS: FooterSection[] = [
  {
    id: "learn-more",
    name: "LEARN MORE",
    children: [
      { id: "about", name: "About Us", href: "/about" },
      { id: "faqs", name: "FAQ", href: "/frequently-asked-questions" },
      { id: "privacy-policy", name: "Privacy Policy", href: "/privacy-policy" },
      {
        id: "terms-and-conditions",
        name: "Terms & Conditions",
        href: "/terms-and-conditions",
      },
    ],
  },
  {
    id: "support",
    name: "SUPPORT",
    children: [
      { id: "contact-us", name: "Contact Us", href: "/contact-us" },
      { id: "warranty", name: "Warranty", href: "/warranty" },
      {
        id: "shipping-returns",
        name: "Shipping & Returns",
        href: "/shipping-returns",
      },
    ],
  },
];

const getTargetFromMetadata = (metadata?: Array<{key: string; value: string}>) => {
  const targetMetadata = metadata?.find(meta => meta.key === "target");
  return targetMetadata?.value === "_blank" ? "_blank" : "_self";
};

const Footer = async () => {
  const currentYear = new Date().getFullYear();

  // Fetch footer menu data from backend
  const footerMenu = await fetchMenuBySlug("footer");
  // Always show static data, add dynamic data if available
  const dynamicSections: FooterSection[] =
    footerMenu &&
    typeof footerMenu === "object" &&
    "items" in footerMenu &&
    Array.isArray(footerMenu.items) &&
    footerMenu.items.length > 0
      ? (
          footerMenu.items as Array<{
            id: string;
            name: string;
            children?: Array<{
              id: string;
              name: string;
              url: string;
              metadata?: Array<{
                key: string;
                value: string;
              }>;
            }>;
          }>
        ).map((item) => ({
          id: item.id,
          name: item.name,
          children:
            item.children?.map((child) => ({
              id: child.id,
              name: child.name,
              href: child.url,
              metadata: child.metadata,
            })) || [],
        }))
      : [];

  // Combine static sections with dynamic sections
  const sectionsToRender: FooterSection[] = [
    ...dynamicSections,
    ...STATIC_SECTIONS,
  ];

  return (
    <footer style={{ backgroundColor: "var(--color-secondary-950)" }}>
      <div className="bg-[url('/images/footer-background.png')] container mx-auto px-6 pt-6 md:pt-20 pb-6">
        <div className="flex flex-col lg:flex-row justify-between gap-8 lg:gap-24 pb-20">
          <Link
            href="/"
            prefetch={false}
            aria-label="Home"
            className="flex justify-center md:justify-start lg:justify-start"
          >
            <Image
              src="/icons/appIcon.png"
              alt="App icon"
              width={80}
              height={80}
              className="w-20 h-20 md:w-28 md:h-28 lg:w-44 lg:h-44 object-contain"
            />
          </Link>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 font-secondary gap-6 lg:gap-4 w-full -tracking-wide">
            {sectionsToRender.map((section) => (
              <div key={section.id} className="flex flex-col w-full gap-3">
                <SectionTitle>{section.name}</SectionTitle>
                <div className="flex flex-col gap-2">
                  {section.children.map((child) => {
                    return (
                      <Link
                        prefetch={false}
                        key={child.id}
                        href={child.href || '#'}
                        target={getTargetFromMetadata(child.metadata)}
                        rel={getTargetFromMetadata(child.metadata) === "_blank" ? "noopener noreferrer" : undefined}
                        style={{ color: "var(--color-secondary-100)" }}
                        className="text-base hover:opacity-80 transition-opacity text-center md:text-left lg:text-right"
                      >
                        {child.name}
                      </Link>
                    );
                  })}
                </div>
              </div>
            ))}
            <SiteInfo />
          </div>
        </div>
        <div className="flex w-full flex-col sm:flex-row items-center justify-center sm:justify-between gap-4">
          <SocialLinks />
          <PaymentMethods />
        </div>
        <div className="w-full flex justify-center lg:justify-between items-center gap-2 mt-10">
          <p className="font-normal text-sm font-secondary text-[var(--color-secondary-50)]">
            {`Copyright © ${currentYear} Store Front. All Rights Reserved.`}
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
