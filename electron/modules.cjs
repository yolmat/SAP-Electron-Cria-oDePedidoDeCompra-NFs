const path=require("node:path");
const definitions=[
 {id:"orders",title:"Pedidos de compra",kind:"orders",noun:"pedidos",successLabel:"Pedidos criados",domain:require("./domain.cjs"),spreadsheet:require("./spreadsheet.cjs"),processor:require("./processor.cjs"),createService:require("./service-layer.cjs").createServiceLayer,page:"index.html",ledger:"last-batch.json",template:"Lopes_Planilha_Pedidos_Compra.xlsx",report:"Lopes_Resultado_Pedidos_Compra.xlsx"},
 {id:"invoices",title:"Notas de entrada",kind:"invoices",noun:"notas",successLabel:"Notas criadas",domain:require("./modules/invoices/domain.cjs"),spreadsheet:require("./modules/invoices/spreadsheet.cjs"),processor:require("./modules/invoices/processor.cjs"),createService:require("./modules/invoices/service-layer.cjs").createServiceLayer,page:"invoices.html",ledger:"last-invoices-batch.json",template:"Lopes_Planilha_Notas_Entrada.xlsx",report:"Lopes_Resultado_Notas_Entrada.xlsx"}
];
const modules=Object.freeze(Object.fromEntries(definitions.map(def=>[def.id,Object.freeze({...def,page:path.join(__dirname,"../src",def.page)})])));
function getModule(id){if(typeof id!=="string"||!Object.hasOwn(modules,id))throw new Error("Módulo inválido.");return modules[id];}
module.exports={modules,getModule};
