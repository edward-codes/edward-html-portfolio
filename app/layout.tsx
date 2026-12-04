import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = { title: 'Edward Fumakule | IT Support & Systems Development', description: 'Edward Fredrick Fumakule. IT support, networking and systems development in Dar es Salaam, Tanzania.' };
export default function Layout({children}: Readonly<{children: React.ReactNode}>) { return <html lang="en"><body>{children}</body></html> }
