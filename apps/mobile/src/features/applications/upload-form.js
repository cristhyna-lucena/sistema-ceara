function createDocumentForm(file,documentTypeId){
 if(!file?.exists||!Number.isFinite(file.size)||file.size<=0)throw Error('O arquivo selecionado não está mais disponível. Selecione-o novamente.');
 if(typeof file.bytes!=='function')throw Error('Selecione novamente o arquivo pelo aplicativo.');
 // Expo SDK 58 fetch accepts File/Blob, not React Native's legacy URI descriptor.
 const form=new FormData();form.append('documentTypeId',documentTypeId);form.append('file',file);return form;
}
module.exports={createDocumentForm};
