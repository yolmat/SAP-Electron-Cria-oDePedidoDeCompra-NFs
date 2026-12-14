const FIELDS=[
 ["Código do Fornecedor","CardCode","text"],["Data de Documento","DocDate","date"],["Data de Vencimento","DocDueDate","date"],["NFSE","NumAtCard","text"],["Sigla da Empresa Lopes","branch","text"],["Deposito","WarehouseCode","text"],["Item","ItemCode","text"],["Quantidade","Quantity","number"],["Valor do Pedido","Price","money"],["Centro de Custo","CostingCode","text"],["Natureza do Rendimento","U_TX_CodNatRend","text"],["Usuário","ownerEmail","email"]
];
const HEADERS=FIELDS.map(f=>f[0]),TABLE_HEADERS=["Situação",...HEADERS,"BPLID (empresa)","WarehouseCode (depósito)","EmployeeID (usuário)"];
const LABELS={pending:"Sem envio",lookup:"Consultando filial e usuário",sending:"Enviando",success:"Pedido criado",invalid:"Dados inválidos",error:"Não criado",uncertain:"Conferir no SAP"};
function text(v){if(v==null)return "";if(v instanceof Date)return isNaN(v)?"Data inválida":v.toISOString().slice(0,10);if(typeof v==="object"){if("formula"in v||"sharedFormula"in v)throw new Error("Fórmulas não são aceitas; cole valores.");if(v.richText)return v.richText.map(i=>i.text).join("").trim();if(typeof v.text==="string")return v.text.trim();throw new Error("Conteúdo de célula não suportado.");}return String(v).trim();}
function number(v,money=false){
 if(typeof v!=="number"){let s=text(v).replace(/^R\$\s*/,"");if(s.includes(",")){if(!/^\d+(?:\.\d{3})*,\d+$/.test(s)&&!/^\d+,\d+$/.test(s))throw new Error("Número inválido.");s=s.replaceAll(".","").replace(",",".");}else if(money&&/^\d{1,3}(?:\.\d{3})+$/.test(s))s=s.replaceAll(".","");if(!/^\d+(?:\.\d+)?$/.test(s))throw new Error("Número inválido.");v=Number(s);}
 if(!Number.isFinite(v)||v<=0||v>999999999999)throw new Error("Informe número positivo válido.");return v;
}
function date(v){
 let y,m,d;if(v instanceof Date){if(isNaN(v))throw new Error("Data inválida.");[y,m,d]=[v.getUTCFullYear(),v.getUTCMonth()+1,v.getUTCDate()];}else if(typeof v==="number"){if(!Number.isFinite(v))throw new Error("Data inválida.");return date(new Date(Date.UTC(1899,11,30)+Math.floor(v)*86400000));}else{const s=text(v);let found=/^(\d{4})-(\d{2})-(\d{2})$/.exec(s);if(found)[y,m,d]=found.slice(1).map(Number);else{found=/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s);if(!found)throw new Error("Use DD/MM/AAAA, AAAA-MM-DD ou data Excel.");[d,m,y]=found.slice(1).map(Number);}}
 const result=new Date(Date.UTC(y,m-1,d));if(y<1900||y>2100||result.getUTCFullYear()!==y||result.getUTCMonth()+1!==m||result.getUTCDate()!==d)throw new Error("Data inválida.");return result.toISOString().slice(0,10);
}
function parseRow(values,id){const row={id,display:Array.from({length:HEADERS.length},(_,i)=>values[i]instanceof Date?isNaN(values[i])?"Data inválida":values[i].toISOString().slice(0,10):typeof values[i]==="object"&&values[i]!==null?"[conteúdo não suportado]":String(values[i]??"")),status:"pending",prepared:false,message:"Sem envio"};try{row.data={};FIELDS.forEach(([label,key,type],i)=>{try{if(!text(values[i])&&!(values[i]instanceof Date))throw new Error("Campo obrigatório.");const v=type==="date"?date(values[i]):["money","number"].includes(type)?number(values[i],type==="money"):text(values[i]);if(type==="email"&&!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v))throw new Error("Informe o e-mail do usuário.");row.data[key]=v;row.display[i]=type==="date"?v.split("-").reverse().join("/"):["money","number"].includes(type)?v.toLocaleString("pt-BR",{useGrouping:type==="money",minimumFractionDigits:type==="money"?2:0,maximumFractionDigits:20}):String(v);}catch(e){throw new Error(label+": "+e.message);}});}catch(e){row.status="invalid";row.message=e.message;}return row;}
function payload(data,branchId,ownerId){
 if(!Number.isSafeInteger(branchId)||branchId<=0||!Number.isSafeInteger(ownerId)||ownerId<=0)throw new Error("Identificadores SAP inválidos.");
 const required=(value,name)=>{const result=text(value);if(!result)throw new Error(name+" obrigatório.");return result;};
 return {CardCode:required(data.CardCode,"CardCode"),DocDate:date(data.DocDate),DocDueDate:date(data.DocDueDate),NumAtCard:required(data.NumAtCard,"NumAtCard"),BPL_IDAssignedToInvoice:branchId,DocumentsOwner:ownerId,U_TX_CodNatRend:required(data.U_TX_CodNatRend,"U_TX_CodNatRend"),Comments:"Pedido de compra criado via API",DocumentLines:[{ItemCode:required(data.ItemCode,"ItemCode"),Quantity:number(data.Quantity),Price:number(data.Price,true),WarehouseCode:required(data.WarehouseCode,"WarehouseCode"),CostingCode:required(data.CostingCode,"CostingCode"),Usage:"16"}]};
}
function isPrepared(row){return typeof row.data?.U_TX_CodNatRend==="string"&&row.data.U_TX_CodNatRend.trim()!==""&&typeof row.data?.WarehouseCode==="string"&&row.data.WarehouseCode.trim()!==""&&row.prepared===true&&Number.isSafeInteger(row.branchId)&&row.branchId>0&&Number.isSafeInteger(row.ownerId)&&row.ownerId>0;}
function recoverRows(rows){
 if(!Array.isArray(rows)||rows.some(r=>!r||!Number.isSafeInteger(r.id)||!Array.isArray(r.display)||![10,11,HEADERS.length].includes(r.display.length)||!Object.hasOwn(LABELS,r.status)))throw new Error("Lote salvo inválido.");
 for(const row of rows){
  // Históricos anteriores: dez colunas sem depósito; onze sem natureza do rendimento.
  if(row.display.length===10){row.display.splice(5,0,"");if(row.data)delete row.data.WarehouseCode;row.prepared=false;}
  if(row.display.length===11){row.display.splice(10,0,"");if(row.data)delete row.data.U_TX_CodNatRend;row.prepared=false;}
  if(row.status==="sending")Object.assign(row,{status:"uncertain",message:"Envio interrompido. Confira no SAP antes de reimportar."});
  if(row.status==="lookup")Object.assign(row,{status:"pending",prepared:false,message:"Sem envio — consulta interrompida. Anexe novamente a planilha."});
  if(row.status==="pending"){
   const verified=parseRow(FIELDS.map(([,key],i)=>row.data?.[key]??row.display[i]),row.id);
   if(verified.status==="invalid")Object.assign(row,{status:"invalid",prepared:false,message:verified.message});
   else {row.data=verified.data;if(!isPrepared(row))row.prepared=false;}
  }
 }
 return rows;
}
module.exports={FIELDS,HEADERS,TABLE_HEADERS,LABELS,parseRow,payload,recoverRows,text,number,date,isPrepared,extraValues:row=>[row.branchId??"",row.data?.WarehouseCode==null?"":text(row.data.WarehouseCode),row.ownerId??""]};
