const PARTNER_LOGOS = [
  { src: '/logos/tech-valley-logo.png', alt: 'Partner One', className: 'h-10' },
  { src: '/logos/google-for-education-logo.png', alt: 'Education Partner', className: 'h-12' },
  { src: '/logos/govt-punjab-logo.png', alt: 'Provincial Government', className: 'h-16' },
  { src: '/logos/sedp-logo.png', alt: 'Education Department', className: 'h-12' },
  { src: '/logos/pectaa-logo.png', alt: 'Network A', className: 'h-16' },
];

export default function Footer() {
  return (
    <footer className="mt-12 pt-6 pb-8 border-t border-[#E8EAED]">
      <p className="text-center font-[family-name:var(--font-mono)] text-[10px] uppercase tracking-[1.5px] text-[#9AA0A6] mb-5">
        In partnership with
      </p>
      <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
        {PARTNER_LOGOS.map((logo) => (
          <img
            key={logo.src}
            src={logo.src}
            alt={logo.alt}
            className={`${logo.className} w-auto object-contain opacity-80 hover:opacity-100 transition-opacity`}
          />
        ))}
      </div>
    </footer>
  );
}
