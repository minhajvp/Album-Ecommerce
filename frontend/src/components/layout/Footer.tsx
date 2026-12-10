import React from 'react';
import Link from 'next/link';

// Custom inline vector social icons to avoid any package version conflicts
const TwitterIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
    <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
  </svg>
);

const FacebookIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
    <path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95c4.56-.93 8-4.96 8-9.75z" />
  </svg>
);

const InstagramIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
    <rect x="2" y="2" width="20" height="20" rx="5" ry="5" />
    <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
    <line x1="17.5" y1="6.5" x2="17.51" y2="6.5" />
  </svg>
);

const GithubIcon: React.FC = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" className="shrink-0">
    <path fillRule="evenodd" clipRule="evenodd" d="M12 2C6.477 2 2 6.484 2 12.017c0 4.425 2.865 8.18 6.839 9.504.5.092.682-.217.682-.483 0-.237-.008-.868-.013-1.703-2.782.605-3.369-1.343-3.369-1.343-.454-1.158-1.11-1.466-1.11-1.466-.908-.62.069-.608.069-.608 1.003.07 1.531 1.032 1.531 1.032.892 1.53 2.341 1.088 2.91.832.092-.647.35-1.088.636-1.338-2.22-.253-4.555-1.113-4.555-4.951 0-1.093.39-1.988 1.029-2.688-.103-.253-.446-1.272.098-2.65 0 0 .84-.27 2.75 1.026A9.564 9.564 0 0112 6.844c.85.004 1.705.115 2.504.337 1.909-1.296 2.747-1.027 2.747-1.027.546 1.379.202 2.398.1 2.651.64.7 1.028 1.595 1.028 2.688 0 3.848-2.339 4.695-4.566 4.943.359.309.678.92.678 1.855 0 1.338-.012 2.419-.012 2.747 0 .268.18.58.688.482A10.019 10.019 0 0022 12.017C22 6.484 17.522 2 12 2z" />
  </svg>
);

// Custom inline vector badges matching exact Figma scale of 46.6px x 30px
const VisaBadge: React.FC = () => (
  <div className="bg-white border border-[#E6E6E6] rounded-[5px] h-[30px] w-[46.6px] flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)] hover:border-neutral-300 transition-colors shrink-0 select-none">
    <svg width="28" height="10" viewBox="0 0 94 30" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M37.893 29.355l5.867-27.186h9.378L47.27 29.355h-9.377zM92.738 2.766c-2.181-.837-5.59-1.554-9.827-1.554-10.822 0-18.441 5.485-18.497 13.336-.057 5.814 5.428 9.043 9.575 10.985 4.256 1.996 5.69 3.284 5.671 5.074-.038 2.748-3.447 3.996-6.634 3.996-5.553 0-8.528-.802-13.067-2.733l-1.84-.875-1.954 11.536c3.245 1.433 9.245 2.684 15.428 2.738 11.517 0 19.011-5.437 19.1-13.856.096-4.606-2.871-8.118-9.176-11.002-3.821-1.88-6.166-3.14-6.147-5.056.019-1.745 2.03-3.535 6.425-3.535 3.633-.067 6.28.748 8.277 1.579l.986.467 1.944-11.458.077-.18zm-26.69 16.71c.21 1.258.948 2.193 1.944 2.737l3.652-9.61c-1.84.457-3.69.875-4.492 1.636-.786.747-.948 1.493-1.104 5.237zm-25.042 9.879l-4.108-20.219-5.187 20.219h9.295zM17.159 2.169L9.123 23.473 7.822 17.11C5.834 10.36 0 3.328 0 3.328l.153-.324h15.28c1.378 0 2.516.924 2.793 2.169l3.526 17.585L32.22 2.169h11.436L30.643 29.355H20.732L14.47 5.161c-.248-1.725-1.467-3.003-3.03-3.003h-.21z" fill="#1A1F71"/>
      <path d="M15.432 2.169L11.23 23.473c-.277 1.245-1.415 2.169-2.793 2.169H0s5.834-7.032 7.822-13.782l1.301-6.363c.277-1.245 1.415-2.169 2.793-2.169h3.516z" fill="#F7B600"/>
    </svg>
  </div>
);

const MastercardBadge: React.FC = () => (
  <div className="bg-white border border-[#E6E6E6] rounded-[5px] h-[30px] w-[46.6px] flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)] hover:border-neutral-300 transition-colors shrink-0 select-none">
    <svg width="26" height="16" viewBox="0 0 34 20" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="10" cy="10" r="10" fill="#EB001B" fillOpacity="0.9"/>
      <circle cx="24" cy="10" r="10" fill="#F79E1B" fillOpacity="0.9"/>
      <path d="M17 14.5a6.47 6.47 0 011.83-4.5 6.47 6.47 0 01-1.83-4.5 6.47 6.47 0 01-1.83 4.5 6.47 6.47 0 011.83 4.5z" fill="#FF5F00"/>
    </svg>
  </div>
);

const PaypalBadge: React.FC = () => (
  <div className="bg-white border border-[#E6E6E6] rounded-[5px] h-[30px] w-[46.6px] flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)] hover:border-neutral-300 transition-colors shrink-0 select-none">
    <svg width="26" height="10" viewBox="0 0 34 11" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M11.236 1.135C10.741.344 9.87 0 8.65 0H2.17c-.33 0-.61.24-.66.57L.02 10.3c-.03.22.14.41.36.41h2.95c.33 0 .61-.24.66-.57l.63-4.14c.05-.33.33-.57.66-.57h1.4c2.56 0 4.14-1.25 4.67-3.77c.23-1.07.13-1.92-.41-2.53zm-3.69 2.5c-.17 1.18-.99 1.18-1.93 1.18H4.6l.4-2.6h1.01c.94 0 1.76 0 1.54 1.42z" fill="#003087"/>
      <path d="M18.236 1.135C17.741.344 16.87 0 15.65 0H9.17c-.33 0-.61.24-.66.57L7.02 10.3c-.03.22.14.41.36.41h2.95c.33 0 .61-.24.66-.57l.63-4.14c.05-.33.33-.57.66-.57h1.4c2.56 0 4.14-1.25 4.67-3.77c.23-1.07.13-1.92-.41-2.53zm-3.69 2.5c-.17 1.18-.99 1.18-1.93 1.18h-1.01l.4-2.6h1.01c.94 0 1.76 0 1.54 1.42z" fill="#0079C1" className="translate-x-1.5"/>
    </svg>
  </div>
);

const ApplePayBadge: React.FC = () => (
  <div className="bg-white border border-[#E6E6E6] rounded-[5px] h-[30px] w-[46.6px] flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)] hover:border-neutral-300 transition-colors shrink-0 select-none">
    <span className="text-[11px] font-extrabold text-black font-sans tracking-wide flex items-center gap-0.5 select-none">
      <span className="text-sm -translate-y-[0.5px]"></span>Pay
    </span>
  </div>
);

const GooglePayBadge: React.FC = () => (
  <div className="bg-white border border-[#E6E6E6] rounded-[5px] h-[30px] w-[46.6px] flex items-center justify-center shadow-[0_2px_4px_rgba(0,0,0,0.01)] hover:border-neutral-300 transition-colors shrink-0 select-none">
    <span className="text-[9.5px] font-bold font-sans tracking-tight select-none flex items-center">
      <span className="text-blue-500">G</span>
      <span className="text-red-500">o</span>
      <span className="text-yellow-500">o</span>
      <span className="text-blue-500">g</span>
      <span className="text-green-500">l</span>
      <span className="text-red-500">e</span>
      <span className="text-neutral-800 ml-0.5 font-medium">Pay</span>
    </span>
  </div>
);

export const Footer: React.FC = () => {
  return (
    <footer id="footer" className="bg-white text-black pt-20 pb-10 mt-auto border-t border-neutral-100 font-poppins">
      <div className="luxury-container space-y-16">
        
        {/* Top Directory Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10 md:gap-12">
          
          {/* Brand Info Column */}
          <div className="lg:col-span-2 space-y-6 text-left">
            <span className="font-poppins text-[33.4px] font-extrabold tracking-tight text-black block leading-none">
              Q ALBUMS
            </span>
            <p className="text-[16px] text-black/60 leading-[22px] max-w-sm font-normal">
              We handcraft premium museum-grade wedding albums designed to preserve your most sacred legacy. Preserving memories for generations.
            </p>
            
            {/* Social media icons */}
            <div className="flex items-center gap-3 pt-2">
              {[
                { icon: TwitterIcon, href: "#" },
                { icon: FacebookIcon, href: "#" },
                { icon: InstagramIcon, href: "#" },
                { icon: GithubIcon, href: "#" }
              ].map((social, idx) => {
                const Icon = social.icon;
                return (
                  <a 
                    key={idx}
                    href={social.href}
                    className="w-8 h-8 rounded-full border border-neutral-200 flex items-center justify-center bg-white text-black hover:bg-black hover:text-white hover:border-black transition-all duration-300 shrink-0"
                    aria-label={`Visit our social profile`}
                  >
                    <Icon />
                  </a>
                );
              })}
            </div>
          </div>

          {/* Menus Directory Columns */}
          {[
            {
              title: "COMPANY",
              links: [
                { name: "About", href: "/about" },
                { name: "Features", href: "/about" },
                { name: "Works", href: "/about" },
                { name: "Career", href: "/about" }
              ]
            },
            {
              title: "HELP",
              links: [
                { name: "Customer Support", href: "/about" },
                { name: "Delivery Details", href: "/about" },
                { name: "Terms & Conditions", href: "/terms" },
                { name: "Privacy Policy", href: "/terms" }
              ]
            },
            {
              title: "FAQ",
              links: [
                { name: "Account", href: "/login" },
                { name: "Manage Deliveries", href: "/account/orders" },
                { name: "Orders", href: "/account/orders" },
                { name: "Payments", href: "/account/orders" }
              ]
            },
            {
              title: "RESOURCES",
              links: [
                { name: "Free eBooks", href: "/about" },
                { name: "Development Tutorial", href: "/about" },
                { name: "How to - Blog", href: "/about" },
                { name: "Youtube Playlist", href: "/about" }
              ]
            }
          ].map((col, idx) => (
            <div key={idx} className="space-y-6 text-left">
              <h4 className="text-[16px] uppercase tracking-[0.1em] font-bold text-black leading-none">
                {col.title}
              </h4>
              <ul className="space-y-4 text-[16px] text-black/60 font-normal">
                {col.links.map((link, lIdx) => (
                  <li key={lIdx}>
                    <Link 
                      href={link.href} 
                      className="hover:text-black transition-colors duration-300 leading-[22px] block"
                    >
                      {link.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

        </div>

        {/* Separator Line */}
        <div className="w-full h-[1px] bg-neutral-200/80" />

        {/* Bottom Bar: Copyright left, payment badges right */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 text-[14px] text-black/60 font-normal">
          <span className="text-left font-poppins">
            qalbums.co © 2002-2025, All Rights Reserved
          </span>
          
          {/* High-fidelity custom payment vectors row */}
          <div className="flex items-center gap-3 shrink-0">
            <VisaBadge />
            <MastercardBadge />
            <PaypalBadge />
            <ApplePayBadge />
            <GooglePayBadge />
          </div>
        </div>

      </div>
    </footer>
  );
};

export default Footer;
