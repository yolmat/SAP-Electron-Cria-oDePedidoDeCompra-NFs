const {safeMessage}=require("./redact.cjs");
const {isPrepared}=require("./domain.cjs");
const limit=(value,length)=>Math.min(5,Math.max(1,Math.floor(Number(value))||1),length);
async function session(service,task){let logged=false,fatal="",logoutWarning="";try{await service.login();logged=true;await task();}catch(error){fatal=safeMessage(error);}finally{if(logged)try{await service.logout();}catch(error){logoutWarning="Falha no logout: "+safeMessage(error);}}return {fatal,logoutWarning};}
async function prepareBatch({rows,service,emit,save,concurrency=5}){
 const queue=rows.filter(row=>row.status==="pending");if(!queue.length)return {fatal:"",logoutWarning:""};
 const branches=new Map(),owners=new Map();let cursor=0,stopped=false;
 const cached=(cache,key,load)=>{if(!cache.has(key))cache.set(key,load());return cache.get(key);};
 return session(service,async()=>{
  async function worker(){while(!stopped&&cursor<queue.length){const row=queue[cursor++];delete row.branchId;delete row.ownerId;Object.assign(row,{prepared:false,status:"lookup",message:"Consultando filial e usuário…"});emit({...row});const errors=[];
   try{row.branchId=await cached(branches,row.data.branch,()=>service.getBranch(row.data.branch));}catch(error){errors.push("Filial: "+safeMessage(error));}
   try{row.ownerId=await cached(owners,row.data.ownerEmail,()=>service.getOwner(row.data.ownerEmail));}catch(error){errors.push("Usuário: "+safeMessage(error));}
   row.prepared=!errors.length&&Number.isSafeInteger(row.branchId)&&row.branchId>0&&Number.isSafeInteger(row.ownerId)&&row.ownerId>0;
   Object.assign(row,{status:row.prepared?"pending":"error",message:row.prepared?"Sem envio":errors.join(" · ")||"Identificadores SAP inválidos."});
   try{await save(rows);}catch(error){stopped=true;throw error;}emit({...row});
  }}
  const results=await Promise.allSettled(Array.from({length:limit(concurrency,queue.length)},worker));const failed=results.find(result=>result.status==="rejected");if(failed)throw failed.reason;
 });
}
async function processBatch({rows,service,emit,save,concurrency=5}){
 const queue=rows.filter(row=>row.status==="pending");if(!queue.length)return {fatal:"",logoutWarning:""};
 if(queue.some(row=>!isPrepared(row)))return {fatal:"Anexe novamente a planilha para consultar a filial e o usuário antes do envio.",logoutWarning:""};
 let cursor=0,stopped=false;
 const update=(row,patch)=>{Object.assign(row,patch);emit({...row});};
 return session(service,async()=>{
  async function worker(){while(!stopped&&cursor<queue.length){const row=queue[cursor++];let posting=false;
   try{update(row,{status:"sending",message:"Enviando ao SAP…"});await save(rows);if(stopped){update(row,{status:"pending",message:"Sem envio — lote interrompido."});continue;}
    posting=true;const result=await service.createOrder(row.data,row.branchId,row.ownerId);update(row,{status:"success",message:"Pedido criado",orderDocEntry:result.DocEntry,orderDocNum:result.DocNum,response:result});
   }catch(error){const uncertain=posting&&(error.uncertain||!(error.status>=400&&error.status<500));update(row,{status:uncertain?"uncertain":"error",message:uncertain?"Conferir no SAP antes de reenviar: "+safeMessage(error):safeMessage(error)});}
   try{await save(rows);}catch(error){stopped=true;throw error;}
  }}
  const results=await Promise.allSettled(Array.from({length:limit(concurrency,queue.length)},worker));const failed=results.find(result=>result.status==="rejected");if(failed)throw failed.reason;
 });
}
module.exports={prepareBatch,processBatch};
