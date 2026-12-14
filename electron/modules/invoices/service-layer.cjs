const {createServiceClient,SapError}=require("../../service-client.cjs");
const {integer,resolveOrder,payload}=require("./domain.cjs");
function createServiceLayer(config,transport){return createServiceClient(config,transport,({collection,request,ensureSession})=>{
 async function getOrder(docNum){const number=integer(docNum,"Código do Pedido");const query=new URLSearchParams({$filter:"DocNum eq "+number,$select:"DocEntry,CardCode,NumAtCard,BPL_IDAssignedToInvoice"});const values=await collection("PurchaseOrders?"+query);if(values.length!==1)throw new Error(values.length?"Mais de um pedido encontrado para o código informado.":"Pedido de compra não encontrado no SAP.");return resolveOrder(values[0]);}
 async function createInvoice(data,order){const body=payload(data,order);await ensureSession();const result=await request("PurchaseInvoices","POST",body);if(!Number.isSafeInteger(result?.DocEntry)||result.DocEntry<=0||!Number.isSafeInteger(result.DocNum)||result.DocNum<=0)throw new SapError("SAP não confirmou o número e DocEntry da nota. Confira no SAP antes de reenviar.",0,true);return result;}
 return {getOrder,createInvoice};
});}
module.exports={createServiceLayer,SapError};
