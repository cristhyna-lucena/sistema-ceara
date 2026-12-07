import {File,Paths} from 'expo-file-system';
import {randomUUID} from 'expo-crypto';
import {validateArtifact} from './model';
export async function temporaryArtifact(data:{bytes:Uint8Array;mime:string},kind:'pdf'|'image'){
 validateArtifact(data,kind);
 const file=new File(Paths.cache,'ciptea-card-'+randomUUID()+(kind==='pdf'?'.pdf':'.png'));
 try{file.create();await file.write(data.bytes);return file;}catch(error){removeArtifact(file);throw error;}
}
export function removeArtifact(file:File|null){try{if(file?.exists)file.delete();}catch{/* Cache cleanup is best effort. */}}
