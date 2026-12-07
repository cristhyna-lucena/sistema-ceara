import type { Metadata } from 'next';
import { headers } from 'next/headers';
import './globals.css';
export const metadata: Metadata = { title: 'CIPTEA Digital | Ibiapina', description: 'Cadastro e acompanhamento de solicitações de CIPTEA no Município de Ibiapina, Ceará.', robots: { index: false, follow: false } };
export default async function RootLayout({ children }: { children: React.ReactNode }) {
 await headers();
 return <html lang="pt-BR"><body><a className="skip-link" href="#conteudo">Pular para o conteúdo</a>{children}</body></html>;
}
