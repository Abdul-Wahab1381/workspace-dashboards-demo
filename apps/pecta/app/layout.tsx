import type { Metadata } from 'next';
import { Roboto, Roboto_Mono, Poppins } from 'next/font/google';
import './globals.css';

const poppins = Poppins({ 
  subsets: ['latin'], 
  weight: ['400','500','600','700'], 
  variable: '--font-display' 
});

const roboto = Roboto({ 
  subsets: ['latin'], 
  weight: ['400','500','700'], 
  variable: '--font-body' 
});

const robotoMono = Roboto_Mono({ 
  subsets: ['latin'], 
  variable: '--font-mono' 
});

export const metadata: Metadata = {
  title: 'Network A Workspace Analytics',
  description: 'Network A Workspace Analytics Dashboard',
  icons: { icon: '/logos/pectaa-logo.png' },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${poppins.variable} ${roboto.variable} ${robotoMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
