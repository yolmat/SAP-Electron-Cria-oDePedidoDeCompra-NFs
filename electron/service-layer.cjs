const {createServiceClient,SapError}=require("./service-client.cjs");
const {payload}=require("./domain.cjs");
function createServiceLayer(config,transport){return createServiceClient(config,transport,({collection,request,ensureSession})=>{
  const query=(resource,filter,select)=>resource+"?"+new URLSearchParams({$filter:filter,$select:select});
  const escaped=value=>String(value).replaceAll("'","''");
  async function unique(resource,filter,key,label){const values=await collection(query(resource,filter,key));if(values.length!==1)throw new Error(values.length?label+" com mais de um cadastro no SAP.":label+" não encontrado no SAP.");const id=values[0][key];if(!Number.isSafeInteger(id)||id<=0)throw new Error(label+" sem identificador válido.");return id;}
  async function getBranch(sigla){if(!String(sigla||"").trim())throw new Error("Sigla da empresa em branco.");return unique("BusinessPlaces","U_UPP_SiglaEmpresa eq '"+escaped(sigla)+"'","BPLID","Filial");}
  async function getOwner(email){if(!String(email||"").trim())throw new Error("E-mail em branco.");return unique("EmployeesInfo","eMail eq '"+escaped(email)+"'","EmployeeID","Usuário");}
  async function createOrder(data,branchId,ownerId){await ensureSession();const result=await request("PurchaseOrders","POST",payload(data,branchId,ownerId));if(!Number.isSafeInteger(result?.DocEntry)||result.DocEntry<=0||!Number.isSafeInteger(result.DocNum)||result.DocNum<=0)throw new SapError("SAP não confirmou o número e DocEntry do pedido. Confira no SAP antes de reenviar.",0,true);return result;}
return {getBranch,getOwner,createOrder};
});}
module.exports={createServiceLayer,SapError};
