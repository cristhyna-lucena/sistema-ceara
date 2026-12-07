import { config } from 'dotenv';
import { resolve, dirname } from 'node:path';
import { existsSync } from 'node:fs';
let directory = process.cwd();
while (true) {
 const candidate=resolve(directory,'.env');
 if(existsSync(candidate)) { config({path:candidate,quiet:true}); break; }
 const parent=dirname(directory); if(parent===directory) break; directory=parent;
}
export function configuration() {
 const origin = process.env.WEB_ORIGIN || 'http://localhost:3000';
 const production = process.env.NODE_ENV === 'production';
 if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL obrigatória. Configure o ambiente.');
 if (production) throw new Error('Produção bloqueada: homologação municipal e preparação da implantação ainda pendentes. Consulte docs/TRANSFERENCIA.md.');
 return { origin, production, port: Number(process.env.PORT || 3001) };
}
