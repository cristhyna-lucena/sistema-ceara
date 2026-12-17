import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Atkinson_Hyperlegible_Next } from 'next/font/google';
import './globals.css';
import { DialogProvider } from '../components/dialog';
const fonte = Atkinson_Hyperlegible_Next({ subsets: ['latin'], weight: ['400', '500', '700'], display: 'swap', variable: '--font-base' });
export const metadata: Metadata = { title: 'CIPTEA Digital | Ibiapina', description: 'Cadastro e acompanhamento de solicitações de CIPTEA no Município de Ibiapina, Ceará.', robots: { index: false, follow: false } };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
 await headers();
 return <html lang="pt-BR" className={fonte.variable}><body><a className="skip-link" href="#conteudo">Pular para o conteúdo</a><DialogProvider>{children}</DialogProvider></body></html>;
}
