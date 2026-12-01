import { useState, useMemo, useEffect, useRef } from "react";

// ─── Constantes ───────────────────────────────────────────────
const DEFAULT_OTHER_PERCENT = "3.75"; // taxa padrão ao escolher "Outro (%)"

const DISCOUNT_TYPES = [
  { value: "none",          label: "Sem desconto" },
  { value: "card",          label: "Máquina de cartão (%)" },
  { value: "pix",           label: "Taxa PIX (%)" },
  { value: "other_percent", label: "Outro (%)" },
  { value: "other_fixed",   label: "Outro (R$ fixo)" },
];
const MONTHS = [
  {value:"01",label:"Janeiro"},{value:"02",label:"Fevereiro"},{value:"03",label:"Março"},
  {value:"04",label:"Abril"},{value:"05",label:"Maio"},{value:"06",label:"Junho"},
  {value:"07",label:"Julho"},{value:"08",label:"Agosto"},{value:"09",label:"Setembro"},
  {value:"10",label:"Outubro"},{value:"11",label:"Novembro"},{value:"12",label:"Dezembro"},
];

function fBRL(v){return(v||0).toLocaleString("pt-BR",{style:"currency",currency:"BRL"});}
function fDate(str){const[y,m,d]=str.split("-").map(Number);return new Date(y,m-1,d);}
function load(k,def){try{const s=localStorage.getItem(k);return s?JSON.parse(s):def;}catch{return def;}}
function save(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch{}}
function esc(t){return String(t??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));}

const today=new Date();
const todayStr=today.toISOString().split("T")[0];
const curYear=String(today.getFullYear());
const curMonth=String(today.getMonth()+1).padStart(2,"0");

const EMPTY_FORM={
  osNumber:"", description:"", mechanic:"", vehicle:"",
  type:"percent", baseValue:"", commission:"",
  discountType:"none", discountValue:"", date:todayStr,
};

// ─── Ícones 3D (SVG, sem dependências) ────────────────────────
const PALETTE={
  gold:  ["#fde68a","#f59e0b","#92400e"],
  blue:  ["#93c5fd","#3b82f6","#1e3a8a"],
  green: ["#86efac","#22c55e","#14532d"],
  red:   ["#fda4af","#f43f5e","#881337"],
  violet:["#c4b5fd","#8b5cf6","#4c1d95"],
  teal:  ["#99f6e4","#14b8a6","#134e4a"],
  slate: ["#cbd5e1","#64748b","#1e293b"],
  orange:["#fdba74","#f97316","#7c2d12"],
};
const WRENCH="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z";
const GLYPHS={
  plus:   <path d="M12 5v14M5 12h14"/>,
  wrench: <path d={WRENCH}/>,
  car:    <><path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/></>,
  report: <><path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="M9 12h6M9 16h4"/></>,
  coin:   <><circle cx="12" cy="12" r="9"/><path d="M14.5 9.5c-.5-.8-1.4-1.2-2.5-1.2-1.5 0-2.5.8-2.5 1.9s1 1.6 2.5 1.9 2.5.8 2.5 1.9-1 1.9-2.5 1.9c-1.1 0-2-.4-2.5-1.2M12 6.5v1.8M12 15.7v1.8"/></>,
  percent:<><path d="M19 5L5 19"/><circle cx="6.5" cy="6.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/></>,
  chart:  <path d="M5 20v-6M12 20V5M19 20v-9"/>,
  check:  <path d="M5 12.5l4.5 4.5L19 7.5"/>,
  trash:  <path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>,
  edit:   <path d="M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16zM13.5 6.5l4 4"/>,
  file:   <><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></>,
  down:   <path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 20h14"/>,
  up:     <path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 20h14"/>,
  chevUp: <path d="M6 15l6-6 6 6"/>,
  chevDn: <path d="M6 9l6 6 6-6"/>,
  alert:  <path d="M12 8v5M12 16.5v.5M10.3 3.9L2.5 17.5a2 2 0 0 0 1.7 3h15.6a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z"/>,
};
function Glyph({name,size=18,stroke="currentColor",sw=2}){
  return(
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={stroke} strokeWidth={sw}
      strokeLinecap="round" strokeLinejoin="round" style={{flexShrink:0,filter:"drop-shadow(0 1px 1px rgba(0,0,0,.35))"}}>
      {GLYPHS[name]}
    </svg>
  );
}
function Icon({name,color="blue",size=40}){
  const [a,b,c]=PALETTE[color];
  const lift=Math.max(3,Math.round(size*0.1));
  return(
    <span className="cp-ico" style={{
      width:size,height:size,borderRadius:Math.round(size*0.3),marginBottom:lift,
      background:`linear-gradient(150deg,${a} 0%,${b} 55%,${c} 135%)`,
      boxShadow:`0 ${lift}px 0 ${c}, 0 ${Math.round(size*0.3)}px ${Math.round(size*0.4)}px rgba(0,0,0,.45), inset 0 2px 1px rgba(255,255,255,.6), inset 0 -${Math.round(size*0.08)}px ${Math.round(size*0.12)}px rgba(0,0,0,.25)`,
    }}>
      <span className="cp-gloss"/>
      <Glyph name={name} size={Math.round(size*0.54)} stroke="#fff" sw={2.2}/>
    </span>
  );
}

// ─── Logo ComissõesPro ────────────────────────────────────────
function Logo({size=56}){
  return(
    <svg className="cp-logo" width={size} height={size} viewBox="0 0 64 64" aria-label="ComissõesPro">
      <defs>
        <linearGradient id="lgRim" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fef3c7"/><stop offset="1" stopColor="#d97706"/></linearGradient>
        <linearGradient id="lgFace" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#fde047"/><stop offset="1" stopColor="#f59e0b"/></linearGradient>
        <linearGradient id="lgBadge" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7dd3fc"/><stop offset="1" stopColor="#2563eb"/></linearGradient>
      </defs>
      <ellipse cx="30" cy="60" rx="20" ry="3" fill="rgba(0,0,0,.4)"/>
      <circle cx="30" cy="33" r="26" fill="#92400e"/>
      <circle cx="30" cy="29" r="26" fill="url(#lgRim)"/>
      <circle cx="30" cy="29" r="20.5" fill="url(#lgFace)" stroke="#b45309" strokeWidth="1.2"/>
      <path d="M40 18L20 40" stroke="#7c2d12" strokeWidth="4.5" strokeLinecap="round"/>
      <circle cx="22.5" cy="20.5" r="4.2" fill="none" stroke="#7c2d12" strokeWidth="3.6"/>
      <circle cx="37.5" cy="37.5" r="4.2" fill="none" stroke="#7c2d12" strokeWidth="3.6"/>
      <path d="M12 21a20 20 0 0 1 13-11" stroke="#fff" strokeOpacity=".75" strokeWidth="3" strokeLinecap="round" fill="none"/>
      <rect x="35" y="37" width="27" height="27" rx="9" fill="#1e3a8a"/>
      <rect x="35" y="34" width="27" height="27" rx="9" fill="url(#lgBadge)" stroke="#bfdbfe" strokeOpacity=".6"/>
      <g transform="translate(40 39) scale(.7)"><path d={WRENCH} fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"/></g>
    </svg>
  );
}

// ─── Números animados ─────────────────────────────────────────
function useCountUp(v){
  const [d,setD]=useState(v);
  const from=useRef(v);
  useEffect(()=>{
    if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches){setD(v);from.current=v;return;}
    const start=performance.now(),a=from.current,dur=550;
    let raf;
    const tick=t=>{
      const p=Math.min(1,(t-start)/dur),e=1-Math.pow(1-p,3),cur=a+(v-a)*e;
      setD(cur);from.current=cur;
      if(p<1) raf=requestAnimationFrame(tick);
    };
    raf=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(raf);
  },[v]);
  return d;
}
function Money({v,prefix=""}){const d=useCountUp(v);return <>{prefix}{fBRL(d)}</>;}

// ─── Lista editável (Mecânicos e Veículos) ────────────────────
function ManagerList({title,icon,color,tip,placeholder,emptyText,items,usage,onAdd,onRename,onRemove}){
  const [name,setName]=useState("");
  const [editing,setEditing]=useState(null);
  const [editVal,setEditVal]=useState("");
  const [confirm,setConfirm]=useState(null);

  function add(){ if(onAdd(name)) setName(""); }
  function saveEdit(old){ if(onRename(old,editVal)){setEditing(null);setEditVal("");} }

  return(
    <div className="cp-card">
      <div className="cp-card-title"><Icon name={icon} color={color} size={38}/>{title}<span className="cp-badge">{items.length}</span></div>
      <div className="cp-tip">{tip}</div>
      <div className="cp-add-row">
        <input className="cp-input" placeholder={placeholder} value={name}
          onChange={e=>setName(e.target.value)} onKeyDown={e=>{if(e.key==="Enter")add();}}/>
        <button className="cp-btn cp-btn-blue" onClick={add}><Glyph name="plus" size={16}/>Cadastrar</button>
      </div>
      {items.length===0
        ?<div className="cp-empty"><Icon name={icon} color="slate" size={52}/><div>{emptyText}</div></div>
        :items.map(it=>(
          <div key={it} className="cp-list-row">
            {editing===it
              ?<>
                <input className="cp-input" autoFocus value={editVal} onChange={e=>setEditVal(e.target.value)}
                  onKeyDown={e=>{if(e.key==="Enter")saveEdit(it);if(e.key==="Escape")setEditing(null);}}/>
                <button className="cp-btn cp-btn-green cp-sm" onClick={()=>saveEdit(it)}><Glyph name="check" size={15}/>Salvar</button>
                <button className="cp-btn cp-btn-gray cp-sm" onClick={()=>setEditing(null)}>Cancelar</button>
              </>
              :<>
                <Icon name={icon} color={color} size={30}/>
                <div className="cp-list-name">
                  {it}
                  <small>{usage(it)} lançamento(s)</small>
                </div>
                {confirm===it
                  ?<div className="cp-confirm">
                      <span>Excluir?</span>
                      <button className="cp-btn cp-btn-red cp-sm" onClick={()=>{onRemove(it);setConfirm(null);}}>Sim</button>
                      <button className="cp-btn cp-btn-gray cp-sm" onClick={()=>setConfirm(null)}>Não</button>
                    </div>
                  :<>
                    <button className="cp-iconbtn" title="Editar" onClick={()=>{setEditing(it);setEditVal(it);}}><Icon name="edit" color="blue" size={30}/></button>
                    <button className="cp-iconbtn" title="Excluir" onClick={()=>setConfirm(it)}><Icon name="trash" color="red" size={30}/></button>
                  </>}
              </>}
          </div>
        ))}
    </div>
  );
}

// ─── Componente principal ─────────────────────────────────────
export default function App() {
  const [entries,  setEntries]  = useState(()=>load("cmp_entries",[]));
  const [mechanics,setMechanics]= useState(()=>load("cmp_mechanics",[]));
  const [vehicles, setVehicles] = useState(()=>load("cmp_vehicles",[]));
  const [form,     setForm]     = useState(EMPTY_FORM);
  const [filterMonth, setFM]    = useState(curMonth);
  const [filterYear,  setFY]    = useState(curYear);
  const [filterMech,  setFMech] = useState("todos");
  const [toast,    setToast]    = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const [tab,      setTab]      = useState("launch");
  const [showPdf,  setShowPdf]  = useState(false);
  const [pdfMech,  setPdfMech]  = useState("todos");
  const [gdStatus, setGdStatus] = useState("idle");

  // Persistência automática (fica salvo para sempre neste navegador)
  useEffect(()=>save("cmp_entries",entries),[entries]);
  useEffect(()=>save("cmp_mechanics",mechanics),[mechanics]);
  useEffect(()=>save("cmp_vehicles",vehicles),[vehicles]);
  // Pede ao navegador para não apagar os dados salvos automaticamente
  useEffect(()=>{try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist();}catch{}},[]);

  // Cálculos do formulário
  const gross = useMemo(()=>{
    const base=parseFloat(form.baseValue)||0;
    const c=parseFloat(form.commission)||0;
    return form.type==="percent"?(base*c)/100:c;
  },[form.baseValue,form.commission,form.type]);

  const disc = useMemo(()=>{
    const dv=parseFloat(form.discountValue)||0;
    const base=parseFloat(form.baseValue)||0;
    if(form.discountType==="none") return 0;
    if(form.discountType==="other_fixed") return dv;
    return(base*dv)/100;
  },[form.discountType,form.discountValue,form.baseValue]);

  const net = useMemo(()=>Math.max(0,gross-disc),[gross,disc]);

  // Lançamentos filtrados
  const filtered = useMemo(()=>entries.filter(e=>{
    const[y,m]=e.date.split("-");
    return m===filterMonth&&y===filterYear&&(filterMech==="todos"||e.mechanic===filterMech);
  }),[entries,filterMonth,filterYear,filterMech]);

  const sum=(list)=>({
    base:  list.reduce((s,e)=>s+e.baseValue,0),
    disc:  list.reduce((s,e)=>s+e.discountAmount,0),
    net:   list.reduce((s,e)=>s+e.commissionNet,0),
    gross: list.reduce((s,e)=>s+e.commissionGross,0),
  });
  const totals = useMemo(()=>sum(filtered),[filtered]);

  const monthNow = useMemo(()=>{
    const l=entries.filter(e=>{const[y,m]=e.date.split("-");return y===curYear&&m===curMonth;});
    return {...sum(l),count:l.length};
  },[entries]);

  const years = useMemo(()=>{
    const s=new Set(entries.map(e=>e.date.split("-")[0]));
    s.add(curYear); return Array.from(s).sort((a,b)=>b-a);
  },[entries]);

  function toast_(msg,type="success"){
    setToast({msg,type});setTimeout(()=>setToast(null),3000);
  }

  // Tipo de desconto: "Outro (%)" já preenche 3,75%
  function changeDiscountType(v){
    setForm(f=>({...f,discountType:v,discountValue:v==="other_percent"?DEFAULT_OTHER_PERCENT:""}));
  }

  function handleAdd(){
    if(!form.osNumber.trim())   return toast_("Informe o número da O.S.","error");
    if(!form.description.trim())return toast_("Informe o serviço realizado.","error");
    if(!form.mechanic)          return toast_("Selecione o mecânico.","error");
    if(!form.vehicle)           return toast_("Selecione o veículo.","error");
    if(!form.baseValue||parseFloat(form.baseValue)<=0) return toast_("Informe o valor do serviço.","error");
    if(!form.commission||parseFloat(form.commission)<=0) return toast_("Informe a comissão.","error");
    if(form.discountType!=="none"&&(!form.discountValue||parseFloat(form.discountValue)<=0))
      return toast_("Informe o valor do desconto.","error");

    setEntries(prev=>[{
      id:Date.now(),
      osNumber:form.osNumber.trim(),
      description:form.description.trim(),
      mechanic:form.mechanic,
      vehicle:form.vehicle,
      type:form.type,
      baseValue:parseFloat(form.baseValue),
      commission:parseFloat(form.commission),
      commissionGross:gross,
      discountType:form.discountType,
      discountValue:parseFloat(form.discountValue)||0,
      discountAmount:disc,
      commissionNet:net,
      date:form.date,
    },...prev]);
    setForm(EMPTY_FORM);
    toast_("Lançamento adicionado!");
  }

  function moveEntry(id,dir){
    const idx=entries.findIndex(e=>e.id===id);
    if(idx===-1) return;
    const arr=[...entries];
    const sw=dir==="up"?idx-1:idx+1;
    if(sw<0||sw>=arr.length) return;
    [arr[idx],arr[sw]]=[arr[sw],arr[idx]];
    setEntries(arr);
  }

  // ── Cadastro de mecânicos e veículos (cadastrar, editar, excluir) ──
  const KINDS={
    mech:{list:mechanics,set:setMechanics,field:"mechanic",label:"Mecânico"},
    veh: {list:vehicles, set:setVehicles, field:"vehicle", label:"Veículo"},
  };
  function addItem(kind,raw){
    const k=KINDS[kind],n=raw.trim();
    if(!n){toast_(`Informe o nome do ${k.label.toLowerCase()}.`,"error");return false;}
    if(k.list.some(x=>x.toLowerCase()===n.toLowerCase())){toast_("Já cadastrado.","error");return false;}
    k.set(p=>[...p,n]);toast_(`${n} cadastrado!`);return true;
  }
  function renameItem(kind,old,raw){
    const k=KINDS[kind],n=raw.trim();
    if(!n){toast_("O nome não pode ficar vazio.","error");return false;}
    if(n===old) return true;
    if(k.list.some(x=>x!==old&&x.toLowerCase()===n.toLowerCase())){toast_("Já existe com esse nome.","error");return false;}
    k.set(p=>p.map(x=>x===old?n:x));
    // mantém o histórico de lançamentos com o nome novo
    setEntries(p=>p.map(e=>e[k.field]===old?{...e,[k.field]:n}:e));
    setForm(f=>f[k.field]===old?{...f,[k.field]:n}:f);
    if(kind==="mech"){ if(filterMech===old)setFMech(n); if(pdfMech===old)setPdfMech(n); }
    toast_("Alteração salva!");return true;
  }
  function removeItem(kind,name){
    const k=KINDS[kind];
    k.set(p=>p.filter(x=>x!==name));
    setForm(f=>f[k.field]===name?{...f,[k.field]:""}:f);
    if(kind==="mech"){ if(filterMech===name)setFMech("todos"); if(pdfMech===name)setPdfMech("todos"); }
    toast_(`${name} excluído.`,"error");
  }
  const usage=(kind)=>(n)=>entries.filter(e=>e[KINDS[kind].field]===n).length;

  // ── Backup / restauração ──
  function gdSync(){
    try{
      const data=JSON.stringify({entries,mechanics,vehicles,savedAt:new Date().toISOString()},null,2);
      const blob=new Blob([data],{type:"application/json"});
      const url=URL.createObjectURL(blob);
      const a=document.createElement("a");
      a.href=url;
      a.download=`comissoespro-backup-${new Date().toISOString().split("T")[0]}.json`;
      document.body.appendChild(a);a.click();document.body.removeChild(a);
      URL.revokeObjectURL(url);
      setGdStatus("ok");
      toast_("Backup baixado com sucesso!");
    }catch{
      setGdStatus("error");
      toast_("Erro ao gerar backup.","error");
    }
  }
  function gdRestore(e){
    const file=e.target.files[0];
    if(!file) return;
    const reader=new FileReader();
    reader.onload=(ev)=>{
      try{
        const data=JSON.parse(ev.target.result);
        if(data.entries) setEntries(data.entries);
        if(data.mechanics) setMechanics(data.mechanics);
        if(data.vehicles) setVehicles(data.vehicles);
        toast_("Dados restaurados com sucesso!");
      }catch{ toast_("Arquivo inválido.","error"); }
    };
    reader.readAsText(file);
    e.target.value="";
  }

  // ── PDF ──
  function printHTML(html){
    const old=document.getElementById("pdf-frame");
    if(old) old.remove();
    const iframe=document.createElement("iframe");
    iframe.id="pdf-frame";
    iframe.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0;visibility:hidden";
    document.body.appendChild(iframe);
    const doc=iframe.contentWindow.document;
    doc.open();doc.write(html);doc.close();
    setTimeout(()=>{
      try{iframe.contentWindow.focus();iframe.contentWindow.print();}
      catch{
        const w=window.open("","_blank");
        if(w){w.document.write(html);w.document.close();w.focus();setTimeout(()=>w.print(),500);}
        else toast_("Não foi possível abrir a impressão. Permita pop-ups para este site.","error");
      }
    },500);
  }

  function generatePDF(){
    const ml=MONTHS.find(m=>m.value===filterMonth)?.label;
    const period=`${ml} ${filterYear}`;
    const list=entries.filter(e=>{
      const[y,m]=e.date.split("-");
      return m===filterMonth&&y===filterYear&&(pdfMech==="todos"||e.mechanic===pdfMech);
    });
    if(!list.length) return toast_("Nenhum lançamento para este período.","error");
    const pt=sum(list);
    const mechName=pdfMech==="todos"?"Todos os Mecânicos":pdfMech;
    const rows=list.map((e,i)=>`
      <tr style="background:${i%2===0?"#f9fafb":"#fff"}">
        <td>${esc(e.osNumber)}</td><td>${esc(e.description)}</td><td>${esc(e.vehicle)}</td>
        <td>${esc(e.mechanic)}</td><td>${fDate(e.date).toLocaleDateString("pt-BR")}</td>
        <td>${fBRL(e.baseValue)}</td>
        <td>${e.type==="percent"?e.commission+"%":"Fixo"}</td>
        <td style="color:#dc2626">${e.discountAmount>0?"- "+fBRL(e.discountAmount):"-"}</td>
        <td style="color:#16a34a;font-weight:700">${fBRL(e.commissionNet)}</td>
      </tr>`).join("");
    const sigLine=(n,r)=>`<div class="sig"><div class="sl"></div><b>${esc(n)}</b><small>${r}</small></div>`;
    const sigs=pdfMech==="todos"
      ?mechanics.map(m=>sigLine(m,"Mecânico")).join("")
      :sigLine(pdfMech,"Mecânico")+sigLine("Responsável","Empregador");
    const html=`<!DOCTYPE html><html lang="pt-BR"><head><meta charset="UTF-8"/>
    <title>Comissões ${period}</title><style>
    *{margin:0;padding:0;box-sizing:border-box;-webkit-print-color-adjust:exact;print-color-adjust:exact}
    body{font-family:Arial,sans-serif;padding:32px;color:#111}
    .brand{font-size:11px;font-weight:700;color:#d97706;letter-spacing:1px;margin-bottom:4px}
    h1{font-size:20px;color:#1e3a5f;margin-bottom:4px}.sub{font-size:12px;color:#6b7280;margin-bottom:18px}
    .info{background:#f3f4f6;border-radius:6px;padding:12px 16px;display:flex;gap:28px;flex-wrap:wrap;margin-bottom:16px}
    .il{font-size:10px;color:#6b7280;text-transform:uppercase;font-weight:700}.iv{font-size:14px;font-weight:700;margin-top:2px}
    table{width:100%;border-collapse:collapse;font-size:12px;margin-bottom:18px}
    th{background:#1e3a5f;color:#fff;padding:8px 10px;text-align:left;font-size:11px}
    td{padding:7px 10px;border-bottom:1px solid #e5e7eb}
    .tots{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:24px}
    .tc{flex:1;min-width:140px;border-radius:6px;padding:10px 14px}
    .tbase{background:#e0f2fe;border:3px solid #0284c7}.tdisc{background:#fee2e2;border:3px solid #dc2626}
    .tgross{background:#eff6ff;border:1px solid #bfdbfe}.tnet{background:#dcfce7;border:3px solid #16a34a}
    .tl{font-size:11px;text-transform:uppercase;font-weight:800;color:#374151}
    .tv{font-size:20px;font-weight:900;margin-top:4px}
    .tbase .tv{color:#0284c7}.tdisc .tv{color:#dc2626}.tgross .tv{color:#2563eb}.tnet .tv{color:#16a34a}
    .decl{font-size:12px;font-weight:600;margin-bottom:24px}
    .sigs{display:flex;gap:32px;flex-wrap:wrap}.sig{flex:1;min-width:160px;display:flex;flex-direction:column;align-items:center;gap:6px}
    .sl{width:100%;border-top:2px solid #374151}.sig b{font-size:12px}.sig small{font-size:11px;color:#9ca3af}
    .foot{margin-top:24px;font-size:10px;color:#9ca3af;text-align:center;border-top:1px solid #e5e7eb;padding-top:10px}
    </style></head><body>
    <div class="brand">COMISSÕESPRO</div>
    <h1>Relatório de Comissões</h1>
    <div class="sub">Período: ${period} • Gerado em: ${new Date().toLocaleDateString("pt-BR")}</div>
    <div class="info">
      <div><div class="il">Mecânico</div><div class="iv">${esc(mechName)}</div></div>
      <div><div class="il">Período</div><div class="iv">${period}</div></div>
      <div><div class="il">Serviços</div><div class="iv">${list.length}</div></div>
    </div>
    <table><thead><tr><th>O.S.</th><th>Serviço</th><th>Veículo</th><th>Mecânico</th><th>Data</th><th>Vlr Serviço</th><th>Comissão</th><th>Desconto</th><th>Líquido</th></tr></thead>
    <tbody>${rows}</tbody></table>
    <div class="tots">
      <div class="tc tbase"><div class="tl">Total Mão de Obra</div><div class="tv">${fBRL(pt.base)}</div></div>
      <div class="tc tdisc"><div class="tl">Total Desconto Taxas</div><div class="tv">- ${fBRL(pt.disc)}</div></div>
      <div class="tc tgross"><div class="tl">Comissão Bruta</div><div class="tv">${fBRL(pt.gross)}</div></div>
      <div class="tc tnet"><div class="tl">Comissão a Receber</div><div class="tv">${fBRL(pt.net)}</div></div>
    </div>
    <div class="decl">Declaro que recebi os valores acima referentes ao período de ${period}.</div>
    <div class="sigs">${sigs}</div>
    <div class="foot">ComissõesPro • ${new Date().toLocaleString("pt-BR")}</div>
    </body></html>`;
    printHTML(html);
    setShowPdf(false);
  }

  const discIsPercent=form.discountType!=="none"&&form.discountType!=="other_fixed";
  const TABS=[["launch","Lançar","plus","green"],["mechanics","Mecânicos","wrench","blue"],["vehicles","Veículos","car","violet"],["report","Relatório","report","gold"]];

  // ─── Render ───────────────────────────────────────────────────
  return(
    <div className="cp-root">
      <style>{CSS}</style>

      {toast&&(
        <div className={`cp-toast ${toast.type==="error"?"err":"ok"}`}>
          <Glyph name={toast.type==="error"?"alert":"check"} size={18} stroke="#fff"/>{toast.msg}
        </div>
      )}

      {/* Modal PDF */}
      {showPdf&&(
        <div className="cp-overlay" onClick={()=>setShowPdf(false)}>
          <div className="cp-modal" onClick={e=>e.stopPropagation()}>
            <div className="cp-card-title"><Icon name="file" color="violet" size={42}/>Gerar PDF</div>
            <div className="cp-modal-sub">{MONTHS.find(m=>m.value===filterMonth)?.label} {filterYear}</div>
            <label className="cp-label">Mecânico</label>
            <select className="cp-input" style={{marginTop:6,marginBottom:20}} value={pdfMech} onChange={e=>setPdfMech(e.target.value)}>
              <option value="todos">Todos os mecânicos</option>
              {mechanics.map(m=><option key={m} value={m}>{m}</option>)}
            </select>
            <div style={{display:"flex",gap:10}}>
              <button className="cp-btn cp-btn-gray" onClick={()=>setShowPdf(false)}>Cancelar</button>
              <button className="cp-btn cp-btn-violet" style={{flex:1}} onClick={generatePDF}><Glyph name="file" size={16}/>Gerar e imprimir</button>
            </div>
          </div>
        </div>
      )}

      {/* Header */}
      <header className="cp-header">
        <Logo size={60}/>
        <div className="cp-brand">
          <div className="cp-brand-name">Comissões<span>Pro</span></div>
          <div className="cp-brand-sub">Comissões e taxas sob controle</div>
        </div>
        <div className="cp-header-actions">
          <button className="cp-btn cp-btn-gray" onClick={gdSync}>
            <Glyph name="down" size={16}/>{gdStatus==="ok"?"Backup feito":"Fazer backup"}
          </button>
          <label className="cp-btn cp-btn-gray">
            <Glyph name="up" size={16}/>Restaurar
            <input type="file" accept=".json" style={{display:"none"}} onChange={gdRestore}/>
          </label>
        </div>
      </header>

      {/* Resumo do mês */}
      <section className="cp-stats">
        <div className="cp-stat">
          <Icon name="check" color="green" size={46}/>
          <div><div className="cp-stat-l">A receber no mês</div><div className="cp-stat-v" style={{color:"#4ade80"}}><Money v={monthNow.net}/></div></div>
        </div>
        <div className="cp-stat">
          <Icon name="coin" color="gold" size={46}/>
          <div><div className="cp-stat-l">Mão de obra no mês</div><div className="cp-stat-v" style={{color:"#fbbf24"}}><Money v={monthNow.base}/></div></div>
        </div>
        <div className="cp-stat">
          <Icon name="wrench" color="blue" size={46}/>
          <div><div className="cp-stat-l">Serviços no mês</div><div className="cp-stat-v" style={{color:"#93c5fd"}}>{monthNow.count}</div></div>
        </div>
      </section>

      {/* Abas */}
      <nav className="cp-tabs">
        {TABS.map(([k,l,ic,co])=>(
          <button key={k} className={`cp-tab ${tab===k?"active":""}`} onClick={()=>setTab(k)}>
            <Icon name={ic} color={co} size={30}/>{l}
          </button>
        ))}
      </nav>

      <main key={tab} className="cp-view">

      {/* ── LANÇAR ── */}
      {tab==="launch"&&(
        <div className="cp-card">
          <div className="cp-card-title"><Icon name="plus" color="green" size={38}/>Novo lançamento</div>
          <div className="cp-tip">Preencha os campos e clique em <b>Adicionar lançamento</b>.</div>

          <div className="cp-row">
            <div className="cp-field" style={{maxWidth:150}}>
              <label className="cp-label">Nº da O.S. <i>*</i></label>
              <input className="cp-input" placeholder="Ex: 00123" value={form.osNumber}
                onChange={e=>setForm(f=>({...f,osNumber:e.target.value}))}/>
            </div>
            <div className="cp-field">
              <label className="cp-label">Serviço realizado <i>*</i></label>
              <input className="cp-input" placeholder="Ex: Troca de óleo, revisão..." value={form.description}
                onChange={e=>setForm(f=>({...f,description:e.target.value}))}/>
            </div>
          </div>

          <div className="cp-row">
            <div className="cp-field">
              <label className="cp-label">Mecânico <i>*</i></label>
              <select className="cp-input" value={form.mechanic} onChange={e=>setForm(f=>({...f,mechanic:e.target.value}))}>
                <option value="">Selecione o mecânico...</option>
                {mechanics.map(m=><option key={m} value={m}>{m}</option>)}
              </select>
              {mechanics.length===0&&<span className="cp-hint">Cadastre mecânicos na aba Mecânicos</span>}
            </div>
            <div className="cp-field">
              <label className="cp-label">Veículo <i>*</i></label>
              <select className="cp-input" value={form.vehicle} onChange={e=>setForm(f=>({...f,vehicle:e.target.value}))}>
                <option value="">Selecione o veículo...</option>
                {vehicles.map(v=><option key={v} value={v}>{v}</option>)}
              </select>
              {vehicles.length===0&&<span className="cp-hint">Cadastre veículos na aba Veículos</span>}
            </div>
            <div className="cp-field" style={{maxWidth:160}}>
              <label className="cp-label">Data</label>
              <input className="cp-input" type="date" value={form.date}
                onChange={e=>setForm(f=>({...f,date:e.target.value}))}/>
            </div>
          </div>

          <div className="cp-sec"><Icon name="coin" color="gold" size={30}/>Valor e comissão</div>
          <div className="cp-row">
            <div className="cp-field">
              <label className="cp-label">Valor do serviço (R$) <i>*</i></label>
              <input className="cp-input" type="number" min="0" step="0.01" placeholder="0,00" value={form.baseValue}
                onChange={e=>setForm(f=>({...f,baseValue:e.target.value}))}/>
            </div>
            <div className="cp-field" style={{maxWidth:210}}>
              <label className="cp-label">Tipo de comissão</label>
              <div className="cp-toggle">
                <button className={form.type==="percent"?"on":""} onClick={()=>setForm(f=>({...f,type:"percent",commission:""}))}>% Percentual</button>
                <button className={form.type==="fixed"?"on":""} onClick={()=>setForm(f=>({...f,type:"fixed",commission:""}))}>R$ Fixo</button>
              </div>
            </div>
            <div className="cp-field">
              <label className="cp-label">{form.type==="percent"?"% da comissão":"Valor fixo da comissão (R$)"} <i>*</i></label>
              <input className="cp-input" type="number" min="0" step="0.01"
                placeholder={form.type==="percent"?"Ex: 10 (para 10%)":"Ex: 50,00"} value={form.commission}
                onChange={e=>setForm(f=>({...f,commission:e.target.value}))}/>
            </div>
          </div>

          <div className="cp-sec"><Icon name="percent" color="red" size={30}/>Desconto / taxa da máquina</div>
          <div className="cp-row">
            <div className="cp-field" style={{maxWidth:240}}>
              <label className="cp-label">Tipo de desconto</label>
              <select className="cp-input" value={form.discountType} onChange={e=>changeDiscountType(e.target.value)}>
                {DISCOUNT_TYPES.map(d=><option key={d.value} value={d.value}>{d.label}</option>)}
              </select>
            </div>
            {form.discountType!=="none"&&(
              <div className="cp-field">
                <label className="cp-label">{discIsPercent?"% da taxa":"Valor fixo do desconto (R$)"}</label>
                <input className="cp-input" type="number" min="0" step="0.01"
                  placeholder={discIsPercent?"Ex: 3,5":"Ex: 10,00"} value={form.discountValue}
                  onChange={e=>setForm(f=>({...f,discountValue:e.target.value}))}/>
                {form.discountType==="other_percent"&&form.discountValue===DEFAULT_OTHER_PERCENT&&
                  <span className="cp-hint ok">Taxa padrão de 3,75% já aplicada. Você pode alterar se precisar.</span>}
              </div>
            )}
          </div>

          {gross>0&&(
            <div className="cp-preview">
              <div className="cp-prow"><span><Icon name="coin" color="gold" size={26}/>Valor do serviço (mão de obra)</span><b style={{color:"#cbd5e1"}}><Money v={parseFloat(form.baseValue)||0}/></b></div>
              <div className="cp-prow"><span><Icon name="chart" color="blue" size={26}/>Comissão bruta ({form.type==="percent"?form.commission+"%":"fixo"})</span><b style={{color:"#60a5fa"}}><Money v={gross}/></b></div>
              {disc>0&&<div className="cp-prow"><span><Icon name="percent" color="red" size={26}/>Desconto / taxa</span><b style={{color:"#fb7185"}}>- <Money v={disc}/></b></div>}
              <div className="cp-prow total"><span><Icon name="check" color="green" size={30}/>Comissão a receber pelo mecânico</span><b style={{color:"#4ade80",fontSize:24}}><Money v={net}/></b></div>
            </div>
          )}

          <button className="cp-btn cp-btn-green cp-big" onClick={handleAdd}><Glyph name="check" size={20}/>Adicionar lançamento</button>
        </div>
      )}

      {/* ── MECÂNICOS ── */}
      {tab==="mechanics"&&(
        <ManagerList title="Mecânicos" icon="wrench" color="blue"
          tip="Cadastre, edite ou exclua mecânicos. Eles aparecem como opção na hora de lançar."
          placeholder="Nome do mecânico" emptyText="Nenhum mecânico cadastrado ainda."
          items={mechanics} usage={usage("mech")}
          onAdd={n=>addItem("mech",n)} onRename={(o,n)=>renameItem("mech",o,n)} onRemove={n=>removeItem("mech",n)}/>
      )}

      {/* ── VEÍCULOS ── */}
      {tab==="vehicles"&&(
        <ManagerList title="Veículos" icon="car" color="violet"
          tip='Cadastre, edite ou exclua veículos. Tudo fica salvo neste navegador para usar sempre. Ex: "Toyota Corolla - ABC-1234"'
          placeholder="Ex: Toyota Corolla - ABC-1234" emptyText="Nenhum veículo cadastrado ainda."
          items={vehicles} usage={usage("veh")}
          onAdd={n=>addItem("veh",n)} onRename={(o,n)=>renameItem("veh",o,n)} onRemove={n=>removeItem("veh",n)}/>
      )}

      {/* ── RELATÓRIO ── */}
      {tab==="report"&&(
        <>
          <div className="cp-filter">
            <div className="cp-filter-group">
              <span className="cp-label">Filtrar:</span>
              <select className="cp-input cp-sel" value={filterMonth} onChange={e=>setFM(e.target.value)}>
                {MONTHS.map(m=><option key={m.value} value={m.value}>{m.label}</option>)}
              </select>
              <select className="cp-input cp-sel" value={filterYear} onChange={e=>setFY(e.target.value)}>
                {years.map(y=><option key={y}>{y}</option>)}
              </select>
              <select className="cp-input cp-sel" value={filterMech} onChange={e=>setFMech(e.target.value)}>
                <option value="todos">Todos os mecânicos</option>
                {mechanics.map(m=><option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            {filtered.length>0&&(
              <button className="cp-btn cp-btn-violet" onClick={()=>setShowPdf(true)}><Glyph name="file" size={16}/>Gerar PDF</button>
            )}
          </div>

          <div className="cp-totals">
            <div className="cp-total" style={{"--c":"#38bdf8"}}>
              <Icon name="coin" color="blue" size={44}/><div><div className="cp-stat-l">Total mão de obra</div><div className="cp-stat-v" style={{color:"#38bdf8"}}><Money v={totals.base}/></div></div>
            </div>
            <div className="cp-total" style={{"--c":"#fb7185"}}>
              <Icon name="percent" color="red" size={44}/><div><div className="cp-stat-l">Total desconto taxas</div><div className="cp-stat-v" style={{color:"#fb7185"}}><Money v={totals.disc} prefix="- "/></div></div>
            </div>
            <div className="cp-total" style={{"--c":"#60a5fa"}}>
              <Icon name="chart" color="violet" size={44}/><div><div className="cp-stat-l">Comissão bruta</div><div className="cp-stat-v" style={{color:"#a5b4fc"}}><Money v={totals.gross}/></div></div>
            </div>
            <div className="cp-total hero" style={{"--c":"#4ade80"}}>
              <Icon name="check" color="green" size={52}/><div><div className="cp-stat-l">Comissão a receber</div><div className="cp-stat-v" style={{color:"#4ade80",fontSize:26}}><Money v={totals.net}/></div></div>
            </div>
          </div>

          <div className="cp-card">
            <div className="cp-card-title">
              <Icon name="report" color="gold" size={38}/>
              {MONTHS.find(m=>m.value===filterMonth)?.label} {filterYear}
              {filterMech!=="todos"&&<span className="cp-tag">{filterMech}</span>}
              <span className="cp-badge">{filtered.length}</span>
            </div>
            {filtered.length===0
              ?<div className="cp-empty"><Icon name="report" color="slate" size={52}/><div>Nenhum lançamento neste período.</div></div>
              :filtered.map((e,idx)=>{
                const gi=entries.findIndex(en=>en.id===e.id);
                return(
                  <div key={e.id} className="cp-entry">
                    <div className="cp-order">
                      <button onClick={()=>moveEntry(e.id,"up")} disabled={gi===0} title="Subir"><Glyph name="chevUp" size={14}/></button>
                      <span>{idx+1}</span>
                      <button onClick={()=>moveEntry(e.id,"down")} disabled={gi===entries.length-1} title="Descer"><Glyph name="chevDn" size={14}/></button>
                    </div>
                    <div className="cp-entry-main">
                      <div className="cp-entry-desc"><span className="cp-os">OS #{e.osNumber}</span>{e.description}</div>
                      <div className="cp-chips">
                        <span className="cp-chip" style={{borderColor:"#6366f1",color:"#a5b4fc"}}><Glyph name="wrench" size={12}/>{e.mechanic}</span>
                        <span className="cp-chip" style={{borderColor:"#0ea5e9",color:"#7dd3fc"}}><Glyph name="car" size={12}/>{e.vehicle}</span>
                        <span className="cp-chip">{e.type==="percent"?`${e.commission}%`:"Fixo"} s/ {fBRL(e.baseValue)}</span>
                        {e.discountType!=="none"&&<span className="cp-chip" style={{borderColor:"#f87171",color:"#f87171"}}>-{e.discountType!=="other_fixed"?`${e.discountValue}%`:fBRL(e.discountAmount)} taxa</span>}
                        <span className="cp-date">{fDate(e.date).toLocaleDateString("pt-BR")}</span>
                      </div>
                    </div>
                    <div className="cp-entry-right">
                      <div className="cp-entry-val">{fBRL(e.commissionNet)}</div>
                      {deleteId===e.id
                        ?<div className="cp-confirm">
                            <span>Remover?</span>
                            <button className="cp-btn cp-btn-red cp-sm" onClick={()=>{setEntries(p=>p.filter(x=>x.id!==e.id));setDeleteId(null);toast_("Removido.","error");}}>Sim</button>
                            <button className="cp-btn cp-btn-gray cp-sm" onClick={()=>setDeleteId(null)}>Não</button>
                          </div>
                        :<button className="cp-iconbtn" title="Excluir" onClick={()=>setDeleteId(e.id)}><Icon name="trash" color="red" size={28}/></button>}
                    </div>
                  </div>
                );
              })}
          </div>
        </>
      )}
      </main>

      <footer className="cp-footer">ComissõesPro • seus dados ficam salvos neste navegador. Faça backup de vez em quando.</footer>
    </div>
  );
}

// ─── Estilos ──────────────────────────────────────────────────
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@400;600;700;800&display=swap');
.cp-root{--bg:#080d1a;--panel:#111a2f;--panel2:#0b1325;--line:rgba(148,163,184,.16);--txt:#eef2ff;--mut:#94a3b8;
  min-height:100vh;max-width:1000px;margin:0 auto;padding:22px 16px 40px;color:var(--txt);
  font-family:'Sora','Segoe UI',system-ui,sans-serif;position:relative;
  background:radial-gradient(900px 420px at 0% -5%,rgba(245,158,11,.16),transparent 60%),radial-gradient(800px 500px at 100% 105%,rgba(20,184,166,.14),transparent 60%),var(--bg)}
.cp-root *{box-sizing:border-box}
body{margin:0;background:#080d1a}

/* ícones 3D */
.cp-ico{position:relative;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;vertical-align:middle;
  transform:perspective(260px) rotateX(0) rotateY(0);transition:transform .25s ease}
.cp-ico:hover{transform:perspective(260px) translateY(-2px) rotateX(14deg) rotateY(-14deg)}
.cp-gloss{position:absolute;inset:0;border-radius:inherit;pointer-events:none;
  background:linear-gradient(160deg,rgba(255,255,255,.5) 0%,rgba(255,255,255,0) 45%)}
.cp-prow .cp-ico,.cp-sec .cp-ico{margin-right:10px}

/* header */
.cp-header{display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:18px}
.cp-logo{filter:drop-shadow(0 8px 14px rgba(245,158,11,.35));animation:cp-float 4.5s ease-in-out infinite}
@keyframes cp-float{0%,100%{transform:translateY(0) rotate(-2deg)}50%{transform:translateY(-5px) rotate(2deg)}}
.cp-brand{flex:1;min-width:180px}
.cp-brand-name{font-size:28px;font-weight:800;letter-spacing:-.8px;line-height:1.05}
.cp-brand-name span{margin-left:6px;font-size:13px;vertical-align:middle;padding:3px 9px;border-radius:8px;color:#451a03;
  background:linear-gradient(150deg,#fde68a,#f59e0b);box-shadow:0 3px 0 #92400e,inset 0 1px 1px rgba(255,255,255,.7);letter-spacing:.3px}
.cp-brand-sub{font-size:12px;color:var(--mut);margin-top:4px}
.cp-header-actions{display:flex;gap:8px;flex-wrap:wrap}

/* botões 3D */
.cp-btn{display:inline-flex;align-items:center;justify-content:center;gap:8px;border:none;border-radius:12px;padding:11px 18px;font:700 13px 'Sora','Segoe UI',sans-serif;
  color:#fff;cursor:pointer;transition:transform .12s ease,box-shadow .12s ease,filter .15s;position:relative;
  --d:#1e293b;box-shadow:0 5px 0 var(--d),0 10px 18px rgba(0,0,0,.4),inset 0 1px 1px rgba(255,255,255,.35);margin-bottom:5px}
.cp-btn:hover{filter:brightness(1.1);transform:translateY(-1px)}
.cp-btn:active{transform:translateY(4px);box-shadow:0 1px 0 var(--d),0 3px 8px rgba(0,0,0,.4),inset 0 1px 1px rgba(255,255,255,.3)}
.cp-btn-blue{background:linear-gradient(160deg,#60a5fa,#2563eb);--d:#1e3a8a}
.cp-btn-green{background:linear-gradient(160deg,#4ade80,#16a34a);--d:#14532d}
.cp-btn-red{background:linear-gradient(160deg,#fb7185,#e11d48);--d:#881337}
.cp-btn-violet{background:linear-gradient(160deg,#a78bfa,#6d28d9);--d:#4c1d95}
.cp-btn-gray{background:linear-gradient(160deg,#64748b,#334155);--d:#0f172a}
.cp-sm{padding:6px 12px;font-size:12px;border-radius:9px;box-shadow:0 3px 0 var(--d),0 6px 10px rgba(0,0,0,.35),inset 0 1px 1px rgba(255,255,255,.3);margin-bottom:3px}
.cp-big{width:100%;padding:16px;font-size:15px;border-radius:14px}
.cp-iconbtn{background:none;border:none;padding:0;cursor:pointer;display:inline-flex}
.cp-iconbtn:active .cp-ico{transform:translateY(2px)}

/* resumo */
.cp-stats,.cp-totals{display:grid;grid-template-columns:repeat(auto-fit,minmax(210px,1fr));gap:12px;margin-bottom:18px}
.cp-stat,.cp-total{display:flex;align-items:center;gap:14px;background:linear-gradient(160deg,var(--panel),var(--panel2));
  border:1px solid var(--line);border-radius:18px;padding:14px 16px;box-shadow:0 12px 24px rgba(0,0,0,.3)}
.cp-total{border-color:color-mix(in srgb,var(--c) 45%,transparent)}
.cp-total.hero{background:linear-gradient(160deg,#0f2a1d,#0b1a14);box-shadow:0 12px 28px rgba(34,197,94,.18)}
.cp-stat-l{font-size:11px;color:var(--mut);font-weight:600;margin-bottom:3px}
.cp-stat-v{font-size:20px;font-weight:800;letter-spacing:-.4px}

/* abas */
.cp-tabs{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:16px}
.cp-tab{display:flex;align-items:center;justify-content:center;gap:10px;padding:10px 12px;border-radius:16px;border:1px solid var(--line);
  background:var(--panel2);color:var(--mut);font:700 14px 'Sora','Segoe UI',sans-serif;cursor:pointer;transition:all .2s ease}
.cp-tab:hover{color:#fff;border-color:rgba(148,163,184,.4)}
.cp-tab.active{color:#fff;background:linear-gradient(160deg,#1e2d52,#16213f);border-color:#f59e0b;box-shadow:0 0 0 1px #f59e0b,0 10px 24px rgba(245,158,11,.22)}
.cp-view{animation:cp-in .28s ease}
@keyframes cp-in{from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:none}}

/* cartões e campos */
.cp-card{background:linear-gradient(170deg,var(--panel),var(--panel2));border:1px solid var(--line);border-radius:20px;padding:22px;margin-bottom:16px;box-shadow:0 14px 30px rgba(0,0,0,.32)}
.cp-card-title{display:flex;align-items:center;gap:12px;flex-wrap:wrap;font-size:17px;font-weight:800;margin-bottom:14px}
.cp-tip{background:rgba(59,130,246,.1);border:1px solid rgba(59,130,246,.35);border-radius:12px;padding:10px 14px;font-size:13px;color:#bfdbfe;margin-bottom:18px;line-height:1.5}
.cp-sec{display:flex;align-items:center;font-size:14px;font-weight:700;color:#e2e8f0;margin:6px 0 12px}
.cp-row{display:flex;gap:12px;flex-wrap:wrap;margin-bottom:14px}
.cp-field{display:flex;flex-direction:column;gap:5px;flex:1;min-width:140px}
.cp-label{font-size:12px;color:var(--mut);font-weight:600}
.cp-label i{color:#fb7185;font-style:normal}
.cp-hint{font-size:11px;color:#fbbf24;margin-top:2px}
.cp-hint.ok{color:#4ade80}
.cp-input{background:#070c19;border:1px solid var(--line);border-radius:12px;padding:11px 13px;color:var(--txt);font:500 14px 'Sora','Segoe UI',sans-serif;outline:none;width:100%;
  box-shadow:inset 0 2px 5px rgba(0,0,0,.45);transition:border-color .15s,box-shadow .15s}
.cp-input:focus{border-color:#f59e0b;box-shadow:inset 0 2px 5px rgba(0,0,0,.45),0 0 0 3px rgba(245,158,11,.22)}
.cp-sel{width:auto}
.cp-toggle{display:flex;gap:6px}
.cp-toggle button{flex:1;padding:10px 8px;border-radius:12px;border:1px solid var(--line);background:#070c19;color:var(--mut);font:700 12px 'Sora','Segoe UI',sans-serif;cursor:pointer;transition:all .15s}
.cp-toggle button.on{color:#fff;background:linear-gradient(160deg,#fbbf24,#d97706);border-color:#fbbf24;box-shadow:0 4px 0 #92400e,inset 0 1px 1px rgba(255,255,255,.5);transform:translateY(-1px)}

/* pré-visualização */
.cp-preview{background:#070c19;border:1px solid rgba(34,197,94,.3);border-radius:16px;padding:14px 16px;margin:6px 0 18px;display:flex;flex-direction:column;gap:12px;box-shadow:inset 0 2px 8px rgba(0,0,0,.4)}
.cp-prow{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:13px;color:var(--mut)}
.cp-prow span{display:flex;align-items:center}
.cp-prow b{font-size:17px;font-weight:800;white-space:nowrap}
.cp-prow.total{border-top:1px solid var(--line);padding-top:12px;color:#bbf7d0;font-weight:700}

/* listas */
.cp-add-row{display:flex;gap:10px;margin-bottom:16px;align-items:flex-start}
.cp-add-row .cp-btn{white-space:nowrap}
.cp-list-row{display:flex;align-items:center;gap:12px;background:#070c19;border:1px solid var(--line);border-radius:14px;padding:10px 14px;margin-bottom:10px;transition:border-color .15s,transform .15s}
.cp-list-row:hover{border-color:rgba(245,158,11,.5);transform:translateX(2px)}
.cp-list-name{flex:1;font-weight:600;font-size:14px;word-break:break-word}
.cp-list-name small{display:block;color:var(--mut);font-weight:400;font-size:11px;margin-top:2px}
.cp-confirm{display:flex;align-items:center;gap:6px;font-size:12px;color:#fb7185;font-weight:600}
.cp-empty{display:flex;flex-direction:column;align-items:center;gap:10px;color:#64748b;text-align:center;padding:30px 0;font-size:14px}
.cp-badge{background:linear-gradient(160deg,#fbbf24,#d97706);color:#451a03;border-radius:20px;padding:2px 11px;font-size:12px;font-weight:800;box-shadow:0 2px 0 #92400e}
.cp-tag{background:#312e81;color:#c7d2fe;border-radius:20px;padding:3px 11px;font-size:12px;font-weight:700}

/* relatório */
.cp-filter{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:12px;margin-bottom:16px}
.cp-filter-group{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cp-entry{display:flex;align-items:flex-start;gap:10px;padding:14px 0;border-bottom:1px solid var(--line)}
.cp-entry:last-child{border-bottom:none}
.cp-order{display:flex;flex-direction:column;align-items:center;gap:2px;min-width:26px}
.cp-order button{background:none;border:none;color:#64748b;cursor:pointer;padding:2px;display:flex}
.cp-order button:hover:not(:disabled){color:#fbbf24}.cp-order button:disabled{opacity:.3;cursor:default}
.cp-order span{font-size:11px;color:#64748b;font-weight:700}
.cp-entry-main{flex:1;min-width:0}
.cp-entry-desc{font-size:14px;font-weight:600;margin-bottom:7px;display:flex;align-items:center;gap:8px;flex-wrap:wrap}
.cp-os{background:rgba(59,130,246,.2);color:#93c5fd;border-radius:8px;padding:2px 9px;font-size:11px;font-weight:700}
.cp-chips{display:flex;align-items:center;gap:6px;flex-wrap:wrap}
.cp-chip{display:inline-flex;align-items:center;gap:5px;background:#070c19;border:1px solid var(--line);border-radius:20px;padding:3px 10px;font-size:11px;color:var(--mut)}
.cp-date{font-size:11px;color:#64748b}
.cp-entry-right{display:flex;flex-direction:column;align-items:flex-end;gap:6px;min-width:96px}
.cp-entry-val{font-size:17px;font-weight:800;color:#4ade80}

/* toast e modal */
.cp-toast{position:fixed;top:16px;right:16px;z-index:999;display:flex;align-items:center;gap:8px;color:#fff;padding:12px 20px;border-radius:14px;font-weight:700;font-size:14px;
  box-shadow:0 5px 0 rgba(0,0,0,.35),0 12px 28px rgba(0,0,0,.45);animation:cp-in .25s ease}
.cp-toast.ok{background:linear-gradient(160deg,#4ade80,#16a34a)}.cp-toast.err{background:linear-gradient(160deg,#fb7185,#e11d48)}
.cp-overlay{position:fixed;inset:0;background:rgba(3,7,18,.78);z-index:100;display:flex;align-items:center;justify-content:center;backdrop-filter:blur(3px)}
.cp-modal{background:linear-gradient(170deg,var(--panel),var(--panel2));border:1px solid var(--line);border-radius:22px;padding:26px;width:92%;max-width:430px;box-shadow:0 24px 60px rgba(0,0,0,.6);animation:cp-in .22s ease}
.cp-modal-sub{font-size:13px;color:var(--mut);margin:-6px 0 18px}
.cp-footer{text-align:center;color:#64748b;font-size:11px;margin-top:24px}

:focus-visible{outline:2px solid #fbbf24;outline-offset:2px}
@media (max-width:700px){
  .cp-tabs{grid-template-columns:repeat(2,1fr)}
  .cp-add-row{flex-direction:column}.cp-add-row .cp-btn{width:100%}
  .cp-brand-name{font-size:24px}
}
@media (prefers-reduced-motion:reduce){*{animation:none!important;transition:none!important}}
`;
