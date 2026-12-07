import type { Metadata } from 'next';
import { VerifyCard } from '../../components/cards';
export const metadata: Metadata = { title: 'Verificar carteira — CIPTEA', robots: { index: false, follow: false } };
export default function VerificationPage() { return <VerifyCard/>; }
